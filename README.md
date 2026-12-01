# Den Editor+ for Animal Jam Classic

A better den editor for the official AJ Classic app on Windows. By 100ugg.

## Download

Get **Den-Editor-Plus.zip** from the [Releases](../../releases/latest) page.

## Install

1. Install the official AJ Classic app first: https://classic.animaljam.com
2. Right-click the downloaded zip, click **Properties**, tick **Unblock**, then click **OK**. Without this, Windows may block the .bat.
3. Unzip it anywhere.
4. Double-click **Build Den Editor+.bat**.
5. Start **DEN EDITOR+** from the Desktop or Start menu.

Your official AJ Classic app is never changed. To update, download the new
zip and run the .bat again. To remove it, run **Remove Den Editor+.bat**.

<details>
<summary>What does the .bat do?</summary>

The .bat runs [builder/build.js](builder/build.js), which copies the official
app and adds [den-editor.js](builder/app/den-editor.js) to the copy. That file
serves the den editor (`den-starter.swf`) from your own PC and passes every
other game request straight to AJ, unchanged.

</details>

## Features

- Arrow keys nudge the selected item(s) 1 pixel, or 10 with + Shift.
- Multi-select: Shift-click adds or removes an item selection
- Right-drag or Shift + left-drag for selection box
- Undo and redo: Ctrl+Z and Ctrl+Y
- Overlay shows which item is in front where items overlap
- Non-member filter button on the den-items bar
- Search box in the recycle menu
- (T)hotkey lowers or raises the den-items bar
- Quiet auto-save
- & MORE QoL!!

## Notes

- Not made by or linked to WildWorks. Use it at your own risk.
- It only changes how the den editor works on your own PC. It does not give
  items, gems or membership, and it does not touch the game servers.
