import os
from functools import partial
from engine import EXAMPLE
from guard import guarded_call, request_decision

check = partial(request_decision, api_key=os.environ.get("FLOWERROOT_AGENT_KEY") or os.environ.get("SHIELDFLOW_AGENT_KEY"))
calls = []
for name, changes in [
    ("Internal draft", {}),
    ("Send email", {"tool": "send_email"}),
    ("Manager draft", {"arguments": dict(EXAMPLE["arguments"], to="manager@example.test")}),
    ("External draft", {"arguments": dict(EXAMPLE["arguments"], to="outside@example.test")}),
]:
    ran = guarded_call(dict(EXAMPLE, **changes), calls.append, check=check)
    print(name, "->", "mock tool ran" if ran else "stopped")
print("Mock calls recorded:", len(calls))
if calls != [EXAMPLE]:
    raise SystemExit("Unexpected result. Check the running service and demo policy.")
