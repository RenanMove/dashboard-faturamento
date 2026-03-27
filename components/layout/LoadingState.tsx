"use client";

export function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div
        className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
        style={{ borderColor: "var(--color-brand)", borderTopColor: "transparent" }}
      />
      <p className="text-muted text-sm">Carregando dados da planilha…</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="card max-w-lg mx-auto mt-12 text-center">
      <div className="text-4xl mb-3">⚠️</div>
      <h3 className="font-semibold mb-1">Erro ao carregar dados</h3>
      <p className="text-sm text-muted mb-4">{message}</p>
      <p className="text-xs text-muted mb-5">
        Verifique se a planilha está pública e o link CSV está correto em{" "}
        <code className="font-mono">.env.local</code>.
      </p>
      <button
        onClick={onRetry}
        className="px-4 py-2 rounded-lg text-sm font-medium text-white"
        style={{ background: "var(--color-brand)" }}
      >
        Tentar novamente
      </button>
    </div>
  );
}

export default LoadingState;
