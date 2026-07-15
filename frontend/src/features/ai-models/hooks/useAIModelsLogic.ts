import { useState, useEffect } from 'react';
import { useModelsStore, type AIModel } from '../stores/models.store';
import { useRouter } from 'next/navigation';

export type DialogStep = 'select_type' | 'local_form' | 'external_form' | 'access_control';

export function useAIModelsLogic() {
  const router = useRouter();
  const { models, fetchModels, addModel, toggleStatus, deleteModel } = useModelsStore();

  useEffect(() => {
    fetchModels();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState<DialogStep>('select_type');

  // Form states - Local LLM
  const [localName, setLocalName] = useState('qwen-72b-chat');
  const [localEndpoint, setLocalEndpoint] = useState('http://localhost:11434/v1');
  const [localContext, setLocalContext] = useState(8192);

  // Form states - External AI Provider
  const [externalProvider, setExternalProvider] = useState('OpenAI');
  const [externalUrl, setExternalUrl] = useState('https://api.openai.com/v1');
  const [externalName, setExternalName] = useState('gpt-4o');
  const [externalKey, setExternalKey] = useState('sk-••••••••••••••••••••••••');
  const [testingConnection, setTestingConnection] = useState(false);
  const [testSuccess, setTestSuccess] = useState(false);

  // Access Control states
  const [workspaceQuery, setWorkspaceQuery] = useState('');
  const [allWorkspaces, setAllWorkspaces] = useState(true);
  const [immediateActivation, setImmediateActivation] = useState(true);

  // Filtered models list
  const filteredModels = models.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.provider.toLowerCase().includes(q) ||
      m.type.toLowerCase().includes(q)
    );
  });

  const handleOpenModal = () => {
    setModalOpen(true);
    setCurrentStep('select_type');
    setTestSuccess(false);
    setTestingConnection(false);
  };

  const handleTestConnection = () => {
    setTestingConnection(true);
    setTestSuccess(false);
    setTimeout(() => {
      setTestingConnection(false);
      setTestSuccess(true);
    }, 1200);
  };

  const handleSaveLocal = () => {
    addModel({
      provider: localName.includes('qwen') ? 'Local Qwen' : 'Local LLM',
      name: localName,
      type: 'Local',
      status: true,
      baseUrl: localEndpoint,
      contextLength: localContext,
    });
    setModalOpen(false);
    // Link to chat page when model is added
    router.push('/chat');
  };

  const handleSaveExternal = () => {
    addModel({
      provider: externalProvider,
      name: externalName,
      type: 'External',
      status: immediateActivation,
      baseUrl: externalUrl,
      apiKey: externalKey,
    });
    setModalOpen(false);
    // Link to chat page when model is added
    router.push('/chat');
  };

  return {
    models: filteredModels,
    searchQuery,
    setSearchQuery,
    modalOpen,
    setModalOpen,
    currentStep,
    setCurrentStep,
    
    // Local form state & actions
    localName,
    setLocalName,
    localEndpoint,
    setLocalEndpoint,
    localContext,
    setLocalContext,
    handleSaveLocal,

    // External form state & actions
    externalProvider,
    setExternalProvider,
    externalUrl,
    setExternalUrl,
    externalName,
    setExternalName,
    externalKey,
    setExternalKey,
    testingConnection,
    testSuccess,
    handleTestConnection,
    handleSaveExternal,

    // Access control state
    workspaceQuery,
    setWorkspaceQuery,
    allWorkspaces,
    setAllWorkspaces,
    immediateActivation,
    setImmediateActivation,

    // Actions
    handleOpenModal,
    toggleStatus,
    deleteModel,
  };
}
