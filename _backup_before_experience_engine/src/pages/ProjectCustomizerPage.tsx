import { useEffect, useState } from 'react';
import { api, getCustomerToken } from '../services/apiClient';
import { SurpriseConfig, LoveCoupon, SurpriseProject } from '../types';
import { SurpriseExperienceViewer } from '../components/SurpriseExperienceViewer';
import { CustomizerModal } from '../components/CustomizerModal';
import { sanitizeConfigMediaForCloud, syncProjectToFirestore } from '../services/firestoreService';
import { hydrateSurpriseConfig } from '../utils/defaultAssets';
import { navigateTo } from '../utils/router';

interface ProjectCustomizerPageProps {
  projectId: string;
}

export function ProjectCustomizerPage({ projectId }: ProjectCustomizerPageProps) {
  const [project, setProject] = useState<SurpriseProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(true);

  useEffect(() => {
    if (!getCustomerToken()) {
      navigateTo('/login', true);
      return;
    }

    api
      .getCustomerProject(projectId)
      .then((res) => {
        setProject({
          ...res.project,
          config: hydrateSurpriseConfig(res.project.config),
        });
      })
      .catch((err) => {
        setError(err?.message || 'Could not load this surprise project.');
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  const handleSaveCloud = async (
    nextConfig: SurpriseConfig
  ): Promise<{ success: boolean; message?: string }> => {
    if (!project) return { success: false, message: 'Project not loaded' };
    try {
      const sanitized = await sanitizeConfigMediaForCloud(nextConfig);
      const updatedTitle = `${sanitized.occasionTitle || 'Surprise'} for ${sanitized.recipientName}`;
      const res = await api.saveCustomerProject(project.id, {
        title: updatedTitle,
        config: sanitized,
      });
      setProject({
        ...res.project,
        config: hydrateSurpriseConfig(res.project.config),
      });
      // Mirror to Firestore if customer also authenticated via Firebase
      syncProjectToFirestore({ ...res.project, config: sanitized }).catch(() => {});
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Failed to save changes to cloud.',
      };
    }
  };

  const handleUpdateCoupons = (coupons: LoveCoupon[]) => {
    if (!project) return;
    const nextConfig = { ...project.config, coupons };
    setProject({ ...project, config: nextConfig });
    handleSaveCloud(nextConfig);
  };

  const handleSaveWish = (wish: string) => {
    if (!project) return;
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const history = project.config.savedWishesHistory || project.config.sealedWishesHistory || [];
    const entry = { id: Date.now().toString(), wish, date: todayStr };
    const nextConfig: SurpriseConfig = {
      ...project.config,
      sealedWish: wish,
      sealedWishDate: todayStr,
      savedWishesHistory: [entry, ...history],
      sealedWishesHistory: [entry, ...history],
    };
    setProject({ ...project, config: nextConfig });
    handleSaveCloud(nextConfig);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDFB] flex items-center justify-center p-6 font-sans-clean">
        <div className="text-sm text-stone-600">Loading your LoveWish Customization Studio...</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-[#FFFDFB] flex items-center justify-center p-6 text-center font-sans-clean">
        <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-8 space-y-4">
          <h2 className="font-serif-romantic text-2xl font-bold text-stone-950">
            Unable to Open Studio
          </h2>
          <p className="text-sm text-stone-600">{error || 'Project not found.'}</p>
          <button
            type="button"
            onClick={() => navigateTo('/dashboard')}
            className="px-5 py-2.5 rounded-xl bg-rose-700 text-white text-sm font-semibold cursor-pointer"
          >
            Back to My Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SurpriseExperienceViewer
        config={project.config}
        readOnlyRecipient={false}
        shareId={project.shareId}
        onUpdateCoupons={handleUpdateCoupons}
        onSaveWish={handleSaveWish}
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        onBackToStudio={() => navigateTo('/dashboard')}
        topBannerLabel={`Studio Preview • ${project.title} (/s/${project.shareId})`}
      />

      <CustomizerModal
        config={project.config}
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        onSave={(newCfg) => setProject({ ...project, config: hydrateSurpriseConfig(newCfg) })}
        ownerAuthenticated={true}
        projectShareId={project.shareId}
        onSaveAsync={handleSaveCloud}
      />
    </>
  );
}
