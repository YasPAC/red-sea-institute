import { Extension } from '@tiptap/core';

/** Pressing Enter on a line that is already empty does nothing, so blank lines never pile up. */
export const NoDoubleBlank = Extension.create({
  name: 'noDoubleBlank',
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { empty, $from } = editor.state.selection;
        return empty && $from.depth === 1 && $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
      },
    };
  },
});
