const helloButton = document.querySelector("#hello-button");
const response = document.querySelector("#response");
const environmentBadge = document.querySelector("#environment-badge");
let hasSaidHello = false;

helloButton.addEventListener("click", () => {
  hasSaidHello = !hasSaidHello;
  response.textContent = hasSaidHello
    ? "Hello right back. Glad you're here!"
    : "Your turn. Give it a click.";
  helloButton.querySelector("span").textContent = hasSaidHello ? "✓" : "↗";
  helloButton.lastChild.textContent = hasSaidHello ? "Say hello again" : "Say hello";
});

fetch("/api/environment", {
  headers: { Accept: "application/json" },
})
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Environment lookup failed (${response.status}).`);
    }

    return response.json();
  })
  .then((data) => {
    if (data.environment === "dev" || data.environment === "uat") {
      environmentBadge.textContent = data.environment.toUpperCase();
      environmentBadge.hidden = false;
    }
  })
  .catch((error) => {
    console.error("Could not load the environment label.", error);
  });
