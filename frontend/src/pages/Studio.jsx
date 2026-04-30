import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import UploadDropzone from "../components/UploadDropzone";
import CameraCapture from "../components/CameraCapture";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";
import { ArrowRight, Info, Camera } from "@phosphor-icons/react";

const STEPS = [
  "Préparation du fichier",
  "Analyse du produit",
  "Génération des déclinaisons",
  "Finalisation",
];

const AI_FAILURE_MSG = "Service en cours de configuration, réessayez plus tard.";

export default function Studio() {
  const { user, refreshUser } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [showCamera, setShowCamera] = useState(false);
  const navigate = useNavigate();
  const pollRef = useRef(null);

  // Cleanup any pending poll interval if the user navigates away.
  useEffect(
    () => () => {
      if (pollRef.current) clearInterval(pollRef.current);
    },
    []
  );

  const handleFile = (f) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setShowCamera(false);
  };

  // Poll the backend until the generation has finished (status != "processing").
  const pollStatus = (genId) => {
    let tick = 0;
    return new Promise((resolve, reject) => {
      pollRef.current = setInterval(async () => {
        tick += 1;
        try {
          const { data } = await api.get(`/generations/${genId}`);
          setStep((s) =>
            data.status === "done" || data.status === "failed"
              ? STEPS.length
              : Math.min(3, Math.max(s, 1 + Math.floor(tick / 5)))
          );
          if (data.status !== "processing") {
            clearInterval(pollRef.current);
            pollRef.current = null;
            resolve(data);
          }
        } catch (err) {
          if (tick > 100) {
            clearInterval(pollRef.current);
            pollRef.current = null;
            reject(err);
          }
        }
      }, 3500);
    });
  };

  const start = async () => {
    if (!file) return;
    setRunning(true);
    setStep(1);
    toast.message("Traitement en cours…");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/generations", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      setStep(2);
      const final = await pollStatus(data.id);
      setStep(STEPS.length);
      await refreshUser();
      if (final.status === "done") {
        toast.success("Série prête.");
        navigate(`/resultats/${final.id}`);
      } else {
        toast.error(AI_FAILURE_MSG);
        setRunning(false);
        setStep(0);
      }
    } catch (err) {
      // 4xx errors keep their detail (validation messages); 5xx → AI failure copy
      const status = err?.response?.status;
      const message =
        status && status >= 400 && status < 500
          ? formatApiError(err)
          : AI_FAILURE_MSG;
      toast.error(message);
      setRunning(false);
      setStep(0);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      {showCamera && (
        <CameraCapture onFile={handleFile} onClose={() => setShowCamera(false)} />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 lg:px-12 py-12">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-10 gap-4">
          <div>
            <p className="eyebrow">Atelier de production</p>
            <h1 className="font-display text-4xl sm:text-5xl text-anthracite mt-3">
              Lancez une nouvelle série.
            </h1>
            <p className="text-sm text-mutedink mt-3 max-w-lg">
              Déposez ou capturez une image. Nous produisons quatre déclinaisons prêtes à publier.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-surfacelight border border-surfaceborder rounded-md px-4 py-3 text-xs text-mutedink">
            <Info size={16} weight="duotone" className="text-accentblue" />
            Séries produites :{" "}
            <span className="text-anthracite font-medium" data-testid="studio-user-count">
              {user?.generation_count ?? 0}
            </span>
          </div>
        </div>

        {!preview && (
          <div className="space-y-6">
            <UploadDropzone onFile={handleFile} disabled={running} />
            <div className="flex items-center gap-3 text-xs text-mutedink">
              <span className="flex-1 h-px bg-surfaceborder" />
              ou
              <span className="flex-1 h-px bg-surfaceborder" />
            </div>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowCamera(true)}
                disabled={running}
                className="btn-dark"
                data-testid="studio-take-photo-btn"
              >
                <Camera size={16} weight="bold" />
                Prendre une photo
              </button>
            </div>
          </div>
        )}

        {preview && (
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <p className="eyebrow mb-3">Image source</p>
              <div className="card-sharp overflow-hidden">
                <img
                  src={preview}
                  alt="Aperçu"
                  className="w-full aspect-square object-cover"
                  data-testid="studio-preview-img"
                />
              </div>
              {!running && (
                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                    }}
                    className="btn-outline py-2 px-4 text-xs"
                    data-testid="studio-change-file-btn"
                  >
                    Changer d'image
                  </button>
                </div>
              )}
            </div>

            <div>
              <p className="eyebrow mb-3">Production</p>
              <div className="card-sharp p-8">
                <h3 className="font-display text-2xl text-anthracite mb-2">
                  {running ? "Traitement en cours…" : "Prêt à produire"}
                </h3>
                <p className="text-sm text-mutedink mb-8">
                  {running
                    ? "Restez sur cette page. La production prend environ une minute."
                    : "Quatre rendus seront préparés simultanément."}
                </p>
                <ul className="space-y-4">
                  {STEPS.map((s, i) => {
                    const done = step > i;
                    const current = running && step === i + 1;
                    return (
                      <li
                        key={s}
                        className="flex items-center gap-4"
                        data-testid={`studio-step-${i}`}
                      >
                        <span
                          className={`h-6 w-6 rounded-full border flex items-center justify-center text-xs transition-all ${
                            done
                              ? "bg-accentblue border-accentblue text-white"
                              : current
                              ? "border-accentblue text-accentblue animate-pulse"
                              : "border-surfaceborder text-mutedink"
                          }`}
                        >
                          {done ? "·" : i + 1}
                        </span>
                        <span
                          className={`text-sm ${
                            done || current ? "text-anthracite" : "text-mutedink"
                          }`}
                        >
                          {s}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {!running && (
                  <button
                    onClick={start}
                    className="btn-primary w-full mt-8"
                    data-testid="studio-start-btn"
                  >
                    Produire les quatre rendus
                    <ArrowRight size={16} weight="bold" />
                  </button>
                )}
                {running && (
                  <div
                    className="mt-8 flex items-center gap-3 text-sm text-mutedink"
                    data-testid="studio-running-indicator"
                  >
                    <div className="h-4 w-4 border-2 border-surfaceborder border-t-accentblue rounded-full animate-spin" />
                    Traitement en cours…
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
