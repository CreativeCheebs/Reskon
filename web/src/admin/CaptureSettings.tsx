import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Form, Input, Select, Space, Typography } from "antd";
import { message } from "../theme/feedback";
import { api } from "../api";
import { useApp } from "../store";
import { WriteButton } from "../offline";
import type { CaptureParse } from "../types";

const FIREWORKS = "https://api.fireworks.ai/inference/v1";
type Provider = "fireworks" | "custom";
type Source = "settings" | "environment" | "";
interface Effective {
  provider: string;
  endpoint: string;
  endpoint_source: Source;
  model: string;
  model_source: Source;
  reasoning_effort: string;
  reasoning_effort_source: Source;
  api_key_set: boolean;
  api_key_source: Source;
}
interface Model { id: string; name: string; reasoning_efforts: string[] }
const effortLabel = (value: string) => value === "default" ? "Model default" : value.charAt(0).toUpperCase() + value.slice(1);

export function CaptureSettings() {
  const { reloadBootstrap } = useApp();
  const [provider, setProvider] = useState<Provider>("fireworks");
  const [endpoint, setEndpoint] = useState("");
  const [model, setModel] = useState("");
  const [reasoning, setReasoning] = useState("default");
  const [key, setKey] = useState("");
  const [eff, setEff] = useState<Effective | null>(null);
  const [configError, setConfigError] = useState("");
  const [models, setModels] = useState<Model[]>([]);
  const [catalogueLoaded, setCatalogueLoaded] = useState(false);
  const [modelError, setModelError] = useState("");
  const [loadingModels, setLoadingModels] = useState(false);
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<CaptureParse | null>(null);
  const request = useRef(0);
  const invalidateModels = useCallback(() => { request.current++; }, []);

  useEffect(() => {
    let active = true;
    api.get<Effective>("/capture/config").then((cfg) => {
      if (!active) return;
      setEff(cfg);
      setProvider(cfg.provider === "fireworks" || cfg.endpoint.replace(/\/+$/, "") === FIREWORKS || !cfg.endpoint ? "fireworks" : "custom");
      setEndpoint(cfg.endpoint);
      setModel(cfg.model);
      setReasoning(cfg.reasoning_effort || "default");
    }).catch((e: Error) => { if (active) setConfigError(e.message); });
    return () => { active = false; invalidateModels(); };
  }, [invalidateModels]);

  const loadModels = useCallback(async (draftKey = "") => {
    const sequence = ++request.current;
    setLoadingModels(true);
    setModelError("");
    try {
      const result = await api.post<{ models: Model[] }>("/capture/models", { provider: "fireworks", ...(draftKey.trim() ? { api_key: draftKey.trim() } : {}) });
      if (sequence !== request.current) return;
      setModels(result.models);
      setCatalogueLoaded(true);
    } catch (e) {
      if (sequence === request.current) setModelError((e as Error).message);
    } finally {
      if (sequence === request.current) setLoadingModels(false);
    }
  }, []);
  const ready = !!eff;
  useEffect(() => {
    if (ready && provider === "fireworks") void loadModels();
    return invalidateModels;
  }, [ready, provider, loadModels, invalidateModels]);

  const selected = models.find((item) => item.id === model);
  const efforts = provider === "custom" ? ["low", "medium", "high"] : selected?.reasoning_efforts ?? [];
  // An unavailable catalogue must not change a saved or inherited choice.
  const unverifiedReasoning = reasoning !== "default" && !efforts.includes(reasoning) && (provider === "custom" || !selected);
  const selectedReasoning = reasoning === "default" || efforts.includes(reasoning) || unverifiedReasoning ? reasoning : "default";
  const missingModel = provider === "fireworks" && catalogueLoaded && !!model && !selected;

  const save = async () => {
    await api.put("/settings/llm_endpoint", provider === "fireworks" ? FIREWORKS : endpoint.trim());
    await api.put("/settings/llm_provider", provider);
    await api.put("/settings/llm_model", model.trim());
    await api.put("/settings/llm_reasoning_effort", selectedReasoning);
    if (key.trim()) await api.put("/settings/llm_api_key", key.trim());
    setKey("");
    await reloadBootstrap();
    setEff(await api.get<Effective>("/capture/config"));
  };
  const perform = async (withTest: boolean) => {
    setBusy(true);
    setTest(null);
    try {
      await save();
      if (withTest) setTest(await api.post<CaptureParse>("/capture", { text: "Worked on stm32 demo, 2 hours" }));
      else message.success("Saved");
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      {configError && <Alert type="error" message={`Could not load capture settings: ${configError}`} />}
      <Form layout="vertical" size="small" disabled={!ready || busy}>
        <Form.Item label="Provider" htmlFor="capture-provider">
          <Select id="capture-provider" value={provider} options={[{ value: "fireworks", label: "Fireworks AI" }, { value: "custom", label: "Custom (OpenAI compatible)" }]} onChange={(value: Provider) => {
            setProvider(value); setTest(null); setModels([]); setCatalogueLoaded(false); setModelError(""); setLoadingModels(false); setReasoning("default");
          }} />
        </Form.Item>
        {provider === "custom" && <Form.Item label="Endpoint (base URL)" htmlFor="capture-endpoint">
          <Input id="capture-endpoint" value={endpoint} onChange={(e) => { setEndpoint(e.target.value); setTest(null); }} placeholder="http://localhost:11434/v1" />
        </Form.Item>}
        <Form.Item label="API key" htmlFor="capture-key" help={eff?.api_key_set ? `A key is set ${eff.api_key_source === "environment" ? "on the server" : "in your settings"}. Leave blank to keep it.` : "Enter your provider's API key. It stays hidden after saving."}>
          <Input.Password id="capture-key" value={key} onChange={(e) => { setKey(e.target.value); setTest(null); }} autoComplete="off" placeholder={eff?.api_key_set ? "Key already set" : undefined} />
        </Form.Item>
        {provider === "fireworks" && <Space direction="vertical" style={{ width: "100%", marginBottom: 12 }}>
          <WriteButton loading={loadingModels} disabled={!ready || busy} onClick={() => void loadModels(key)}>Refresh models</WriteButton>
          {modelError && <Alert type="warning" message="Could not load models" description={`${modelError} Check the API key and press Refresh models.`} />}
        </Space>}
        <Form.Item label="Model" htmlFor="capture-model" help={provider === "fireworks" ? "Choose a model, then Save and test to check that your account can run it." : undefined}>
          {provider === "fireworks" ? <Select id="capture-model" showSearch optionFilterProp="label" loading={loadingModels} placeholder="Pick a model" value={model || undefined}
            options={[...(model && !selected ? [{ value: model, label: model }] : []), ...models.map((item) => ({ value: item.id, label: item.name || item.id }))]}
            onChange={(value: string) => { setModel(value); setReasoning("default"); setTest(null); }} />
            : <Input id="capture-model" value={model} onChange={(e) => { setModel(e.target.value); setReasoning("default"); setTest(null); }} placeholder="Model name" />}
        </Form.Item>
        {missingModel && <Alert style={{ marginBottom: 12 }} type="warning" message="The saved model is not in the current list. Choose another model, or test the saved choice." />}
        <Form.Item label="Reasoning" htmlFor="capture-reasoning" help={unverifiedReasoning ? "The current choice is kept; this model's reasoning support has not been verified." : provider === "fireworks" && !efforts.length ? "No configurable reasoning is known for this model. Its own default is used." : "More reasoning can take longer. Quick capture waits up to 5 seconds."}>
          <Select id="capture-reasoning" value={selectedReasoning} onChange={(value: string) => { setReasoning(value); setTest(null); }} options={[
            ...["default", ...efforts].map((value) => ({ value, label: effortLabel(value) })),
            ...(unverifiedReasoning ? [{ value: reasoning, label: `${effortLabel(reasoning)} (current; support unverified)`, disabled: true }] : []),
          ]} />
        </Form.Item>
        <Space>
          <WriteButton type="primary" disabled={!ready || busy || !model.trim()} loading={busy} onClick={() => void perform(false)}>Save</WriteButton>
          <WriteButton disabled={!ready || busy || !model.trim()} onClick={() => void perform(true)}>Save and test</WriteButton>
        </Space>
        <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>Testing reads an example line. It does not create a task or session.</Typography.Paragraph>
      </Form>
      {test && <Alert style={{ marginTop: 12 }} type={test.fallback ? "warning" : "success"} message={test.fallback ? `Fallback: ${test.fallback_reason}` : "Model answered"} description={<pre style={{ margin: 0, fontSize: 11, whiteSpace: "pre-wrap" }}>{JSON.stringify(test, null, 2)}</pre>} />}
    </div>
  );
}
