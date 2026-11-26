// The shared mock supplies all local interactions. Only the labels for this
// treatment change here; no server calls or account settings are involved.
const terminalSurface = document.getElementById("surface");
const terminalFooter = document.querySelector(".workspace-foot > span:last-child");
function describeTerminalSurface() {
  terminalFooter.textContent = terminalSurface.value === "joined"
    ? "Shared task edges · no card gaps · quiet details"
    : "Tonal task rows · no card gaps · quiet details";
}
terminalSurface.addEventListener("change", describeTerminalSurface);
describeTerminalSurface();
