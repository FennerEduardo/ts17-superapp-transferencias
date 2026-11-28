-- Generated Seed SQL Fixtures for PostgreSQL / MySQL
-- Feature: SuperApp transfers between accounts

INSERT INTO superapp_transfers_between_accounts (id, amount, currency, creditor_account, reference)
VALUES (
  'f47ac10b-58cc-4372-a567-0e02b2c3d479', 'test', 'test', 'test', 'test'
) ON CONFLICT (id) DO NOTHING;
