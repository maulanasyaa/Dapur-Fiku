import { useTheme } from '@/components/theme-provider';

function App() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="font-heading text-3xl">Dapur Fiku</h1>
      <p className="text-muted-foreground">Fondasi frontend siap.</p>
      <button
        type="button"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
      >
        Toggle {theme === 'dark' ? 'Light' : 'Dark'}
      </button>
    </div>
  );
}

export default App;
