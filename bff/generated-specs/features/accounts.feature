@aggregate:Account @owner:customer_id @bian:CurrentAccount @capability:L3
Feature: SuperApp savings accounts
  As a customer of the SuperApp
  I want to open and read my savings accounts
  So that only I can see them and their numbers never leak

  @command:OpenAccount
  Scenario: Open a savings account
    Given a signed-in user
    When the customer opens a savings account in COP
      | field          | rules                 |
      | account_number | required, mask:last4  |
      | currency       | required, currency    |
      | document       | required, sensitive   |
    Then the account is opened
    And an AccountOpened event is published

  @command:OpenAccount
  Scenario: Open the same account twice
    Given a signed-in user
    And an account already opened with the idempotency key "acc-001"
    When the customer sends the same request twice with the same idempotency key
    Then only one account exists

  @query:GetAccount
  Scenario: Read my account
    Given a signed-in user
    When the customer reads the account
    Then the account number is shown as **** 1234

  @query:GetAccount
  Scenario: Read another customer's account
    Given a signed-in user
    And an account that belongs to another customer
    When the customer reads the account
    Then it is not found
