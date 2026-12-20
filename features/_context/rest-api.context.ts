import { When, Then, Given, After } from '@cucumber/cucumber';
import axios, { AxiosResponse } from 'axios';
import expect from 'expect';
import { spawnSync } from 'child_process';
import { deepCompare } from '../_helper/deep-compare';

const apiBaseUrl = 'http://localhost:3000';
let apiToken: string | null = null;
let apiResponse: AxiosResponse;

Given('I use seed data', () => {
  spawnSync(
    'npx',
    ['prisma', 'migrate', 'reset', '--force', '--skip-generate'],
    { stdio: 'ignore' },
  );
});

Given('I use client token', async () => {
  apiToken = 'client-token';
});

Given('I use admin token', async () => {
  apiToken = 'admin-token';
});

Given('I use reader token', async () => {
  apiToken = 'reader-token';
});

Given('I do not use token', async () => {
  apiToken = null;
});

When(
  'I send a {string} request to {string}',
  async (method: string, path: string) => {
    const url = `${apiBaseUrl}${path}`;
    apiResponse = await axios.request({
      method: method,
      url: url,
      validateStatus: () => true,
      headers: apiToken ? { Authorization: `Bearer ${apiToken}` } : {},
    });
  },
);

When(
  'I send a {string} request to {string} with body:',
  async (method: string, path: string, body: string) => {
    const url = `${apiBaseUrl}${path}`;
    apiResponse = await axios.request({
      method: method,
      url: url,
      data: JSON.parse(body),
      validateStatus: () => true,
      headers: apiToken ? { Authorization: `Bearer ${apiToken}` } : {},
    });
  },
);

Then('the response status should be {int}', (statusCode: number) => {
  expect(apiResponse.status).toBe(statusCode);
});

Then(
  'the response body should have the property {string}',
  (property: string) => {
    expect(apiResponse.data).toHaveProperty(property);
  },
);

Then('the response body should contain:', async function (docString: string) {
  const expected = JSON.parse(docString);
  const actual = apiResponse.data;

  deepCompare(actual, expected);
});

Then(
  'the response body should not include callsign {string}',
  (callsign: string) => {
    const callsigns = (apiResponse.data as { callsign: string }[]).map(
      (item) => item.callsign,
    );
    expect(callsigns).not.toContain(callsign);
  },
);

Then(
  'the response body item with callsign {string} should contain:',
  (callsign: string, docString: string) => {
    const item = (apiResponse.data as { callsign: string }[]).find(
      (entry) => entry.callsign === callsign,
    );
    expect(item).toBeDefined();
    deepCompare(item, JSON.parse(docString));
  },
);

Then('I dump response', () => {
  console.log(JSON.stringify(apiResponse.data));
});

After(() => {
  apiToken = null;
});
