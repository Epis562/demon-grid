import { useEffect, useState } from 'react';

interface Props {
  label: string;
  text: string;
  className?: string;
}

export function CopyButton({ label, text, className = 'button' }: Props) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };

  return (
    <button type="button" className={className} onClick={copy}>
      <span aria-live="polite">{result === 'copied' ? 'Copied' : result === 'failed' ? 'Couldn’t copy' : label}</span>
    </button>
  );
}
