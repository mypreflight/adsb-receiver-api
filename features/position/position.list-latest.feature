Feature: I can list the latest position of every callsign

  Scenario: I cannot list positions without a token
    Given I do not use token
    When I send a "GET" request to "/api/v1/position"
    Then the response status should be 401

  Scenario: I cannot list positions with the Transponder's token
    Given I use client token
    When I send a "GET" request to "/api/v1/position"
    Then the response status should be 403

  Scenario: I list the latest report of each callsign, whatever order they arrived in
    Given I use admin token
    When I send a "DELETE" request to "/api/v1/position/LST100"
    Then the response status should be 204
    When I send a "DELETE" request to "/api/v1/position/LST200"
    Then the response status should be 204

    Given I use client token
    When I send a "POST" request to "/api/v1/position" with body:
      """json
      {
        "callsign": "LST100",
        "date": "2026-12-18T12:00:20.000Z",
        "latitude": 50.1,
        "longitude": 8.6,
        "altitude": 12000,
        "verticalRate": 1800,
        "squawk": "1000",
        "groundSpeed": 290,
        "track": 251,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": false
      }
      """
    Then the response status should be 204
    # a report older than the one held arrives after it
    When I send a "POST" request to "/api/v1/position" with body:
      """json
      {
        "callsign": "LST100",
        "date": "2026-12-18T12:00:10.000Z",
        "latitude": 50.05,
        "longitude": 8.62,
        "altitude": 11000,
        "verticalRate": 1900,
        "squawk": "1000",
        "groundSpeed": 280,
        "track": 250,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": false
      }
      """
    Then the response status should be 204
    When I send a "POST" request to "/api/v1/position" with body:
      """json
      {
        "callsign": "LST200",
        "date": "2026-12-18T12:00:15.000Z",
        "latitude": 40.64,
        "longitude": -73.78,
        "altitude": 13,
        "verticalRate": 0,
        "squawk": "2000",
        "groundSpeed": 0,
        "track": 31,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": true
      }
      """
    Then the response status should be 204

    Given I use reader token
    When I send a "GET" request to "/api/v1/position?maxAgeSeconds=600"
    Then the response status should be 200
    And the response body item with callsign "LST100" should contain:
      """json
      {
        "callsign": "LST100",
        "date": "2026-12-18T12:00:20.000Z",
        "latitude": 50.1,
        "longitude": 8.6,
        "altitude": 12000,
        "verticalRate": 1800,
        "squawk": "1000",
        "groundSpeed": 290,
        "track": 251,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": false,
        "receivedAt": "@date('within 1 minute from now')"
      }
      """
    And the response body item with callsign "LST200" should contain:
      """json
      {
        "callsign": "LST200",
        "date": "2026-12-18T12:00:15.000Z",
        "latitude": 40.64,
        "longitude": -73.78,
        "altitude": 13,
        "verticalRate": 0,
        "squawk": "2000",
        "groundSpeed": 0,
        "track": 31,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": true,
        "receivedAt": "@date('within 1 minute from now')"
      }
      """

    # the whole track still keeps both reports
    When I send a "GET" request to "/api/v1/position/LST100"
    Then the response status should be 200
    And the response body should contain:
      """json
      [
        {
          "callsign": "LST100",
          "date": "2026-12-18T12:00:10.000Z",
          "latitude": 50.05,
          "longitude": 8.62,
          "altitude": 11000,
          "verticalRate": 1900,
          "squawk": "1000",
          "groundSpeed": 280,
          "track": 250,
          "alert": false,
          "emergency": false,
          "spi": false,
          "isOnGround": false
        },
        {
          "callsign": "LST100",
          "date": "2026-12-18T12:00:20.000Z",
          "latitude": 50.1,
          "longitude": 8.6,
          "altitude": 12000,
          "verticalRate": 1800,
          "squawk": "1000",
          "groundSpeed": 290,
          "track": 251,
          "alert": false,
          "emergency": false,
          "spi": false,
          "isOnGround": false
        }
      ]
      """

  Scenario: A cleared callsign leaves the list
    Given I use client token
    When I send a "POST" request to "/api/v1/position" with body:
      """json
      {
        "callsign": "LST300",
        "date": "2026-12-18T12:00:00.000Z",
        "latitude": 52.16,
        "longitude": 20.97,
        "altitude": 350,
        "verticalRate": 0,
        "squawk": "2000",
        "groundSpeed": 0,
        "track": 110,
        "alert": false,
        "emergency": false,
        "spi": false,
        "isOnGround": true
      }
      """
    Then the response status should be 204
    Given I use admin token
    When I send a "DELETE" request to "/api/v1/position/LST300"
    Then the response status should be 204
    When I send a "GET" request to "/api/v1/position"
    Then the response status should be 200
    And the response body should not include callsign "LST300"

  Scenario: I can't ask for positions older than a day
    Given I use reader token
    When I send a "GET" request to "/api/v1/position?maxAgeSeconds=86401"
    Then the response status should be 400
