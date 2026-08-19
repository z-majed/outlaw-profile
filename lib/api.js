import { getToken, clearToken } from "./auth.js";

export const GRAPHQL_URL = `https://learn.reboot01.com/api/graphql-engine/v1/graphql`;

export async function gql(query, variables) {
  const token = getToken();
  if (!token) throw new Error("Not signed in");

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (res.status === 401 || res.status === 403) {
    clearToken();
    throw new Error("Your badge expired. Log in again.");
  }

  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0]?.message ?? "GraphQL error");
  if (!json.data) throw new Error("No data returned from the endpoint.");
  return json.data;
}

export const PROFILE_QUERY = `
query Profile($userId: Int!) {
  user(where: { id: { _eq: $userId } }) {
    id
    login
    attrs
    auditRatio
    totalUp
    totalDown
    createdAt
  }
  transaction(
    where: {
      userId: { _eq: $userId }
      type: { _eq: "xp" }
      _or: [
        { object: { type: { _eq: "piscine" } } }
        { _and: [{ object: { type: { _eq: "project" } } }, { path: { _nlike: "%piscine%" } }] }
        { _and: [{ object: { type: { _eq: "exercise" } } }, { path: { _nlike: "%piscine%" } }] }
      ]
    }
    order_by: { createdAt: asc }
  ) {
    id
    type
    amount
    createdAt
    path
    object { name type }
  }
  allXpDiagnostics: transaction(where: { userId: { _eq: $userId }, type: { _eq: "xp" } }) {
    amount
  }
  skills: transaction(
    where: { userId: { _eq: $userId }, type: { _regex: "^skill_" } }
    order_by: { amount: desc }
  ) {
    type
    amount
  }
  progress(
    where: { userId: { _eq: $userId } }
    order_by: { createdAt: desc }
  ) {
    id
    grade
    createdAt
    path
    object { name type }
  }
}
`;

export const PISCINE_ATTEMPTS_QUERY = `
query PiscineAttempts($userId: Int!) {
  result(
    where: { userId: { _eq: $userId }, object: { type: { _eq: "piscine" } } }
    order_by: { createdAt: asc }
  ) {
    id
    path
    createdAt
    object { name type }
  }
}
`;
