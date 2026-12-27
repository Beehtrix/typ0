const params = new URLSearchParams(location.search)
const code = params.get("code"),
  state = params.get("state")
history.replaceState(null, "", location.pathname)
const main = document.getElementById("callback")!
document.title = "SONDA · OpenRouter"
const note = document.createElement("p")
main.append(note)
if (code && state && code.length <= 2048 && state.length === 43) {
  // A provider or browser can sever window.opener during sign-in.
  note.textContent =
    "If SONDA is still waiting, copy this one-time code and paste it into the sign-in window in the game."
  const input = document.createElement("input")
  input.readOnly = true
  input.value = code
  input.setAttribute("aria-label", "Authorization code")
  input.onclick = () => input.select()
  main.append(input)
  if (window.opener) {
    window.addEventListener("message", (event) => {
      if (
        event.origin !== location.origin ||
        event.source !== window.opener ||
        event.data?.type !== "sonda-received" ||
        event.data.state !== state
      )
        return
      input.remove()
      note.textContent = "Code sent. Return to SONDA."
      window.close()
    })
    window.opener.postMessage({ type: "sonda-auth", code, state }, location.origin)
  }
} else note.textContent = "Authorization failed. Return to the game and sign in again."
export {}
