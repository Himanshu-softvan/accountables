import "@testing-library/jest-dom";
localStorage.setItem(
  "accountable-session",
  JSON.stringify({
    access_token: "test-session",
    user: { email: "test@example.com" },
  }),
);
