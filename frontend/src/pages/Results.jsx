import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import VariantCard from "../components/VariantCard";
import AuthenticatedImage from "../components/AuthenticatedImage";
import BackButton from "../components/BackButton";
import { api, formatApiError } from "../lib/api";
import { ArrowLeft, ArrowCounterClockwise } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Results() {
  const { id } = useParams();
  const [gen, setGen] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/generations/${id}`);
        if (!cancelled) setGen(data);
      } catch (err) {
        if (!cancelled) setError(formatApiError(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-12 text-center">
          <div>
            <p className="font-display text-3xl text-anthracite">Série introuvable</p>
            <p className="text-mutedink mt-3 text-sm">{error}</p>
            <Link to="/studio" className="btn-primary mt-8 inline-flex" data-testid="results-back-btn">
              Retour à l'atelier
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!gen) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="h-8 w-8 border-2 border-surfaceborder border-t-accentblue rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-12 py-10">
        <div className="mb-6">
          <BackButton fallback="/tableau-de-bord" testId="results-back-btn" />
        </div>
        <div className="flex items-center justify-between mb-10">
          <div>
            <Link
              to="/tableau-de-bord"
              className="inline-flex items-center gap-2 text-sm text-mutedink hover:text-anthracite transition-colors"
              data-testid="results-back-dashboard"
            >
              <ArrowLeft size={14} weight="bold" />
              Mes déclinaisons
            </Link>
            <h1 className="font-display text-4xl sm:text-5xl text-anthracite mt-4">
              Votre série est prête.
            </h1>
            <p className="text-sm text-mutedink mt-3">
              Survolez une vignette pour télécharger le rendu en PNG ou JPG.
            </p>
          </div>
          <Link
            to="/studio"
            className="btn-dark py-2 px-4 text-xs"
            data-testid="results-new-series-btn"
          >
            <ArrowCounterClockwise size={14} weight="bold" />
            Nouvelle série
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3">
            <p className="eyebrow mb-3">Image source</p>
            <div className="card-sharp overflow-hidden">
              <AuthenticatedImage
                storagePath={gen.original_path}
                alt="Image source"
                className="w-full aspect-square object-cover"
                testId="results-source-img"
              />
            </div>
            <div className="mt-4 text-xs text-mutedink space-y-1">
              <p>
                <span className="text-anthracite">Fichier d'origine</span><br />
                {gen.original_filename}
              </p>
              <p>
                <span className="text-anthracite">Créée le</span><br />
                {new Date(gen.created_at).toLocaleString("fr-FR")}
              </p>
            </div>
          </aside>

          <section className="lg:col-span-9">
            <div className="grid sm:grid-cols-2 gap-5" data-testid="results-grid">
              {gen.variants.map((v, i) => (
                <VariantCard key={v.key} variant={v} index={i} />
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
