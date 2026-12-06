'use client';
const MSG = 'Please title your Word Document';
export default function TitleInput() {
  return (
    <input name="title" className="field" placeholder="Name of the Word Document" required minLength={2} maxLength={120} style={{ width: 300 }}
      onInvalid={(e) => e.currentTarget.setCustomValidity(MSG)} onInput={(e) => e.currentTarget.setCustomValidity('')} />
  );
}
