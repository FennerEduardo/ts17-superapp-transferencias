@aggregate:Transfer @owner:customer_id @bian:PaymentExecution @iso20022:pacs.008 @capability:L3
Feature: SuperApp transfers between accounts
  As a Debtor using the SuperApp
  I want to transfer money to a Creditor account
  So that the payment settles once and only I can see it

  @command:SendTransfer
  Scenario: Send a transfer
    Given a signed-in user
    When the customer sends a transfer of 120.00 COP with the idempotency key "trf-001"
      | field            | rules                 |
      | amount           | required, money       |
      | currency         | required, currency    |
      | creditor_account | required, mask:last4  |
      | reference        | string, max 35        |
    Then the transfer is accepted
    And a TransferSent event is published

  @command:SendTransfer
  Scenario: Duplicated request with the same idempotency key
    Given a signed-in user
    And a transfer already sent with the idempotency key "trf-001"
    When the customer sends the same transfer twice with the same idempotency key
    Then only one movement of 120.00 COP exists

  @command:SendTransfer
  Scenario: Another customer's transfer
    Given a signed-in user
    And a transfer that belongs to another customer
    When the customer sends a transfer on it
    Then it is not found

  @command:SendTransfer
  Scenario: Request without a valid token
    Given a user who is not signed in
    When the customer sends a transfer of 50.00 COP
    Then it is rejected for lack of authorization

  @query:ListTransfers
  Scenario: List my transfers
    Given a signed-in user
    When the customer lists the transfers
    Then only the customer's transfers are shown
