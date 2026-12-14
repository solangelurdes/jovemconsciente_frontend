// Lado esquerdo do login e do registo
export default function AuthHero({ name, sticky = false }: { name: string; sticky?: boolean }) {
  return (
    <div className={`login-hero${sticky ? " sticky-hero" : ""}`}>
      <div className="login-brand">
        {name} <span>Acompanhamento Psicológico</span>
      </div>
      <div>
        <h1>
          A sua mente merece um lugar <em>seguro</em>.
        </h1>
        <p>
          Uma plataforma de acompanhamento psicológico que apoia a reflexão emocional e o aproxima do seu psicólogo,
          sessão após sessão.
        </p>
      </div>
      <div className="login-features">
        <div><strong>Diário</strong>Só partilha o que quiser</div>
        <div><strong>Consultas</strong>Online ou presenciais</div>
        <div><strong>Chat</strong>Com o seu psicólogo</div>
      </div>
    </div>
  );
}
