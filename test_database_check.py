import unittest
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import MagicMock
from uuid import uuid4

from check_supabase import connection_fields, temporary_key
from engine import POLICY


class DatabaseCheckTests(unittest.TestCase):
    def test_template_uses_private_password_prompt_and_verified_tls(self):
        fields = connection_fields("postgresql://postgres.ref:[YOUR-PASSWORD]@aws-0-region.pooler.supabase.com:5432/postgres")
        self.assertEqual(fields["password"], "")
        self.assertEqual(fields["sslmode"], "verify-full")
        self.assertEqual(fields["user"], "postgres.ref")

    def test_reject_unexpected_hosts_and_transaction_pooler(self):
        for uri in ("https://example.test", "postgresql://user@db.demo.supabase.co.example.test/postgres",
                    "postgresql://user@aws-0-region.pooler.supabase.com:6543/postgres"):
            with self.assertRaises(ValueError):
                connection_fields(uri)

    def test_password_and_tls_options(self):
        fields = connection_fields("postgresql://postgres:a%40b@db.demo.supabase.co/postgres?sslmode=disable")
        self.assertEqual(fields["password"], "a@b")
        self.assertEqual(fields["sslmode"], "verify-full")

    def test_test_key_revoked_after_failure_without_printing_secret(self):
        conn = MagicMock()
        row = conn.execute.return_value
        row.fetchall.return_value = [(uuid4(), POLICY)]
        row.fetchone.return_value = (uuid4(),)
        row.rowcount = 1
        output = StringIO()
        with redirect_stdout(output), self.assertRaisesRegex(RuntimeError, "simulated"):
            with temporary_key(conn) as key:
                raise RuntimeError("simulated")
        self.assertNotIn(key, output.getvalue())
        self.assertIn("revoked_at", conn.execute.call_args.args[0])
        self.assertNotIn(key, str(conn.execute.call_args_list))

    def test_existing_policy_mismatch_creates_no_key(self):
        conn = MagicMock()
        conn.execute.return_value.fetchall.return_value = [(uuid4(), {})]
        with self.assertRaises(RuntimeError):
            with temporary_key(conn):
                self.fail("Unexpected key")
        self.assertEqual(conn.execute.call_count, 1)
