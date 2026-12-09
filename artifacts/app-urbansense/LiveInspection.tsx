import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import { C } from './theme';

const FRAME_INTERVAL_MS = 2000;
const INFERENCE_TIMEOUT_MS = 15000;
const metroHost = new URL(`http://${Constants.expoConfig?.hostUri || '127.0.0.1'}`).hostname;
const inferenceUrl = (process.env.EXPO_PUBLIC_INFERENCE_URL || `http://${metroHost}:8000`).replace(/\/+$/, '');

type InferenceResult = {
  model: string;
  potholeCount: number;
  detections: { label: string; confidence: number; box: [number, number, number, number] }[];
};

const detectionLabels: Record<string, string> = { pothole: 'Buraco', manhole_cover: 'Tampa de bueiro' };

export function LiveInspection({ onBack }: { onBack: () => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [monitoring, setMonitoring] = useState(false);

  useEffect(() => {
    const appState = AppState.addEventListener('change', state => setForeground(state === 'active'));
    setForeground(AppState.currentState === 'active');
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => {
      appState.remove();
      back.remove();
    };
  }, [onBack]);

  async function start() {
    const access = permission?.granted ? permission : await requestPermission();
    if (access.granted) setMonitoring(true);
  }

  const permissionBlocked = permission && !permission.granted && !permission.canAskAgain;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
        <Text style={styles.backText}>‹ Voltar</Text>
      </Pressable>
      <Text style={styles.title}>Vídeo ao vivo</Text>
      <Text style={styles.description}>O YOLO analisa um quadro da câmera a cada 2 segundos e toca um aviso quando detecta buraco.</Text>
      {monitoring && foreground && <LiveCamera />}
      {!monitoring && (
        <Text style={styles.description}>
          {permissionBlocked
            ? 'Permita o acesso à câmera nos ajustes do Android para continuar.'
            : 'Os quadros são enviados ao computador pela rede local para análise.'}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !permission || !!permissionBlocked }}
        disabled={!permission || !!permissionBlocked}
        style={[styles.button, (!permission || permissionBlocked) && styles.buttonDisabled]}
        onPress={monitoring ? () => setMonitoring(false) : start}
      >
        <Text style={styles.buttonText}>{monitoring ? 'Parar monitoramento' : 'Iniciar monitoramento'}</Text>
      </Pressable>
    </ScrollView>
  );
}

function LiveCamera() {
  const camera = useRef<CameraView>(null);
  const player = useAudioPlayer(require('./assets/alerta-buraco.wav'));
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<(InferenceResult & { receivedAt: Date }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    let active = true;
    let capturing = false;
    let request: AbortController | undefined;

    async function analyzeFrame() {
      if (!active || capturing || !camera.current) return;
      capturing = true;
      let frame: File | undefined;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const picture = await camera.current.takePictureAsync({ quality: 0.6, shutterSound: false });
        if (!picture) throw new Error('A câmera não retornou um quadro.');
        frame = new File(picture.uri);
        const jpeg = await frame.arrayBuffer();
        if (!active) return;

        request = new AbortController();
        const controller = request;
        timeout = setTimeout(() => controller.abort(), INFERENCE_TIMEOUT_MS);
        const response = await fetch(`${inferenceUrl}/infer`, {
          method: 'POST',
          headers: { 'Content-Type': 'image/jpeg' },
          body: jpeg,
          signal: controller.signal,
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => ({}));
          throw new Error(failure.error || `Servidor respondeu com erro ${response.status}.`);
        }
        const next: InferenceResult = await response.json();
        if (!active) return;

        setError(null);
        setResult({ ...next, receivedAt: new Date() });

        if (next.potholeCount > 0) {
          await player.seekTo(0);
          if (active) player.play();
        }
      } catch (failure) {
        if (active) {
          setError(failure instanceof Error ? failure.message : 'Falha ao analisar o quadro.');
        }
      } finally {
        clearTimeout(timeout);
        request = undefined;
        try {
          if (frame?.exists) frame.delete();
        } catch {
          console.warn('Não foi possível limpar o quadro em cache.');
        }
        capturing = false;
      }
    }

    void analyzeFrame();
    const interval = setInterval(() => void analyzeFrame(), FRAME_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
      request?.abort();
    };
  }, [player, ready]);

  return (
    <>
      <View style={styles.preview}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          animateShutter={false}
          onCameraReady={() => setReady(true)}
          onMountError={({ message }) => {
            setReady(false);
            setError(message);
          }}
        />
        {!ready && !error && <ActivityIndicator color={C.lime} />}
      </View>
      <View style={styles.result}>
        {error && <Text style={styles.error}>{error} Confira a câmera e a conexão com {inferenceUrl}.</Text>}
        {result ? (
          <>
            <Text style={[styles.resultTitle, result.potholeCount > 0 && styles.alert]}>
              {result.potholeCount === 0 ? 'Nenhum buraco detectado' : `${result.potholeCount} ${result.potholeCount === 1 ? 'buraco detectado' : 'buracos detectados'}`}
            </Text>
            <Text style={styles.description}>Último quadro recebido às {result.receivedAt.toLocaleTimeString('pt-BR')}</Text>
            {result.detections.length > 0 && (
              <Text style={styles.description}>
                {result.detections.slice(0, 5).map(({ label, confidence }) => (
                  `${detectionLabels[label] || label} (${Math.round(confidence * 100)}%)`
                )).join(' · ')}
                {result.detections.length > 5 ? ` · mais ${result.detections.length - 5}` : ''}
              </Text>
            )}
            <Text style={styles.model}>{result.model}</Text>
          </>
        ) : !error && <Text style={styles.description}>Aguardando o primeiro resultado…</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  backText: { color: C.lime, fontSize: 16, fontWeight: '600' },
  title: { color: C.text, fontSize: 32, fontWeight: '800' },
  description: { color: C.muted, fontSize: 14, lineHeight: 20 },
  preview: { aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', backgroundColor: C.surface, justifyContent: 'center' },
  result: { padding: 14, gap: 6, backgroundColor: C.surface, borderRadius: 12, borderColor: C.line, borderWidth: 1 },
  resultTitle: { color: C.text, fontWeight: '700', fontSize: 17 },
  alert: { color: C.amber },
  error: { color: C.red, fontSize: 14, lineHeight: 20 },
  model: { color: C.muted, fontSize: 12 },
  button: { backgroundColor: C.lime, borderRadius: 12, alignItems: 'center', padding: 15 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: C.background, fontWeight: '800', fontSize: 15 },
});
