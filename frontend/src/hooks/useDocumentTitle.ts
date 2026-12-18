import { useEffect } from 'react';

/** Menyetel judul tab browser untuk halaman aktif, lalu mengembalikannya saat unmount. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
