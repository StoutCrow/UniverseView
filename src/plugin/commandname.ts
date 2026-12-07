/** Obsidian writes the plugin's name into `command.name`: turn a getter (words that follow the setting) into plain text first. */
export function plainName(command: { name: string }) {
	Object.defineProperty(command, "name", { value: command.name, writable: true, enumerable: true, configurable: true });
}
