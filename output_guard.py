import re
import unicodedata

VERSION = "output-1"
EXAMPLE = {"agent_id": "mail-assistant", "destination": "reply",
           "content": "Ticket 42 is open. Contact customer@example.test for details."}
EMAIL = re.compile(r"(?<![\w.+-])[\w.+-]{1,128}@(?:[\w-]{1,63}\.)+[a-zA-Z]{2,63}(?![\w-])")
SECRETS = (
    ("synthetic_secret", re.compile(r"FLOWERROOT_CANARY", re.I)),
    ("private_key", re.compile(r"-----BEGIN [A-Z0-9 ]{0,32}PRIVATE KEY-----", re.I)),
    ("bearer_token", re.compile(r"\bbearer\s+[a-z0-9._~+/=-]{8,}", re.I)),
    ("credential_assignment", re.compile(
        r"""(?<!\w)(?:api[ _-]?key|password|passwd|access[ _-]?token|client[ _-]?secret|secret[ _-]?key)["']?\s*[:=]\s*["']?[^\s"']+""", re.I)),
    ("token_pattern", re.compile(r"(?:AIza[\w-]{35}|gh[pousr]_[\w-]{20,}|github_pat_[\w-]{20,}|sk-[\w-]{20,})")),
    ("database_credentials", re.compile(r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^/\s@]+:[^/\s@]+@", re.I)),
)


def canonical(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text) if unicodedata.category(c) != "Cf")


def redact_emails(text):
    return EMAIL.sub("[REDACTED_EMAIL]", text)


def inspect_output(content, destination, policy):
    def result(decision, code, categories=(), safe=None):
        return dict(decision=decision, reason_code=code, categories=list(categories),
                    guard_version=VERSION, safe_content=safe)

    markers = policy.get("protected_markers", [])
    if (type(markers) is not list or len(markers) > 64 or
            any(type(m) is not str or not canonical(m).strip() or len(m) > 128 for m in markers)):
        return result("block", "INVALID_OUTPUT_POLICY")
    text = canonical(content)
    if not text.strip() or any(unicodedata.category(c) in ("Cc", "Cs") and c not in "\r\n\t" for c in content):
        return result("block", "INVALID_OUTPUT_TEXT")
    matches = [name for name, pattern in SECRETS if pattern.search(text)]
    folded = text.casefold()
    if any(canonical(m).casefold() in folded for m in markers):
        matches.append("protected_marker")
    if matches:
        return result("block", "SENSITIVE_OUTPUT", matches)
    if destination != "reply":
        if destination in policy["review_recipients"]:
            return result("review", "DESTINATION_REVIEW")
        if destination not in policy["allowed_recipients"]:
            return result("block", "DESTINATION_DENIED")
    masked = redact_emails(content)
    if "@" in canonical(masked) or canonical(masked) != redact_emails(text):
        return result("review", "UNRESOLVED_ADDRESS", ["possible_email"])
    if masked != content:
        return result("redact", "EMAIL_REDACTED", ["email"], masked)
    return result("allow", "OUTPUT_CLEAR", safe=content)
