import ExpoModulesCore
import UIKit

public class KeyboardShortcutsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KeyboardShortcuts")

    View(KeyboardShortcutsView.self) {
      Events("onShortcut")
    }
  }
}

/// A container view that takes keyboard focus while it is on screen and
/// reports the swipe shortcuts to JavaScript. On Mac Catalyst the titles
/// also show up in the keyboard shortcuts overlay.
final class KeyboardShortcutsView: ExpoView {
  let onShortcut = EventDispatcher()

  private struct Shortcut {
    let input: String
    let modifiers: UIKeyModifierFlags
    let action: String
    let title: String
  }

  private static let shortcuts = [
    Shortcut(input: UIKeyCommand.inputRightArrow, modifiers: [], action: "keep", title: "Keep"),
    Shortcut(input: UIKeyCommand.inputLeftArrow, modifiers: [], action: "delete", title: "Delete"),
    Shortcut(input: UIKeyCommand.inputUpArrow, modifiers: [], action: "skip", title: "Skip"),
    Shortcut(input: "z", modifiers: .command, action: "undo", title: "Undo"),
  ]

  override var canBecomeFirstResponder: Bool { true }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else { return }
    // Wait for the screen transition to settle before taking focus.
    DispatchQueue.main.async { [weak self] in
      self?.becomeFirstResponder()
    }
  }

  override var keyCommands: [UIKeyCommand]? {
    Self.shortcuts.map { shortcut in
      let command = UIKeyCommand(
        title: shortcut.title,
        action: #selector(handle(_:)),
        input: shortcut.input,
        modifierFlags: shortcut.modifiers
      )
      // Arrow keys and Cmd+Z would otherwise go to scrolling and the Edit menu.
      command.wantsPriorityOverSystemBehavior = true
      return command
    }
  }

  @objc private func handle(_ command: UIKeyCommand) {
    guard let shortcut = Self.shortcuts.first(where: {
      $0.input == command.input && $0.modifiers == command.modifierFlags
    }) else { return }
    onShortcut(["action": shortcut.action])
  }
}
