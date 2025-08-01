console.log("Email Writer Extension- Content Script Loaded");
//mutation observer to detect changes in the DOM
//BASED ON THE DOM CHANGE I WANT TO DYNAMICALLY ADD BUTTON IN THE EMAIL and it is done via the mutation observer

//list of changes occurred in browser

function createAIButton() {
  // Create a button element
  const button = document.createElement("div");
  button.className = "T-I J-J5-Ji aoO v7 T-I-atl L3";
  button.style.marginRight = "8px";
  button.innerHTML = "AI Reply";
  button.setAttribute("role", "button");
  button.setAttribute("data-tooltip", "Generate AI Reply");
  return button;
}

function getEmailContent() {
  // Find the compose toolbar in Gmail
  const selectors = [
    ".h7",
    ".a3s.aiL",
    ".gmail_quote",
    '[role="presentation"]',
  ];
  for (const selector of selectors) {
    const content = document.querySelector(selector);
    if (content) {
      return content.innerText.trim();
    }
  }
  return "";
}

function findComposeToolbar() {
  // Find the compose toolbar in Gmail
  const selectors = [".btC", ".aDh", '[role="toolbar"]', ".gU.Up"];
  for (const selector of selectors) {
    const toolbar = document.querySelector(selector);
    if (toolbar) {
      return toolbar;
    }
  }
  return null;
}

function injectButton() {
  const existingButton = document.querySelector(".ai-reply-button");
  if (existingButton) existingButton.remove();

  const toolbar = findComposeToolbar();
  if (!toolbar) {
    console.log("Toolbar not found");
    return;
  }
  console.log("Toolbar found , creating AI Reply button");
  const button = createAIButton();
  button.classList.add("ai-reply-button"); // ✅ fixed this line

  button.addEventListener("click", async () => {
    try {
      button.innerHTML = "Generating...";
      button.disabled = true;

      const emailContent = getEmailContent();

      const response = await fetch("http://localhost:8080/api/email/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emailContent: emailContent,
          tone: "professional",
        }),
      });
      if (!response.ok) {
        throw new Error("API request failed");
      }

      const generateReply = await response.text();
      const composeBox = document.querySelector(
        '[role="textbox"][g_editable="true"]'
      ); // ✅ fixed selector typo
      if (composeBox) {
        composeBox.focus();
        document.execCommand("insertText", false, generateReply);
        button.innerHTML = "AI Reply";
      } else {
        console.error("Compose box not found");
      }
    } catch (error) {
      console.error(error);
      alert("Error generating reply");
    } finally {
      button.innerHTML = "AI Reply";
      button.disabled = false;
    }
  });

  toolbar.insertBefore(button, toolbar.firstChild);
}

// MutationObserver callback  this mutation observer is the browser API that allows you to watch for changes in the DOM tree
// and execute a callback function when changes are detected
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    const addedNodes = Array.from(mutation.addedNodes); // added node properties contains a node that is added to the dom
    const hasComposeElement = addedNodes.some((node) => {
      //some in js is func that checks if at least one meets the condition
      return (
        node.nodeType === Node.ELEMENT_NODE &&
        (node.matches('.aDh, .btC, [role="dialog"]') ||
          node.querySelector('.aDh, .btC, [role="dialog"]'))
      );
    });

    if (hasComposeElement) {
      console.log("Compose element detected, adding button");
      setTimeout(injectButton, 500); // delay to ensure the button is added after the compose element is ready
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true, // observe all child nodes and subtrees
});
