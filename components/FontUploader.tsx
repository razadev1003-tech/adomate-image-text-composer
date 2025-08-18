'use client';
import { useEditorStore } from '@/lib/store';

export default function FontUploader() {
  const register = useEditorStore((s: { registerCustomFont: any; }) => s.registerCustomFont);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['ttf','otf','woff','woff2'].includes(ext || '')) {
      alert('Please choose a TTF/OTF/WOFF/WOFF2 file.');
      return;
    }
    const family = 'Custom-' + file.name.replace(/\.[^.]+$/, '');
    try {
      const url = URL.createObjectURL(file);
      const font = new FontFace(family, `url(${url})`);
      await font.load();
      (document as any).fonts.add(font);
      register(family);
      alert(`Font "${family}" added. You can pick it in Properties → Font.`);
    } catch (e) {
      alert('Failed to load font.');
    } finally {
      e.currentTarget.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm opacity-80">Custom font</label>
      <input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={onChange}
        className="w-full text-xs" />
    </div>
  );
}
