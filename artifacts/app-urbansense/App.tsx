import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { ImagePickerAsset } from 'expo-image-picker';

type ScreenState = 'ready' | 'photo' | 'analyzing' | 'result';

const C = {
  background: '#111510',
  surface: '#1B211B',
  surfaceRaised: '#242C24',
  line: '#343D33',
  text: '#F4F6F0',
  muted: '#A6B0A2',
  faint: '#778273',
  lime: '#D7F36A',
  amber: '#FFC45C',
  red: '#FF806D',
};

export default function App() {
  const [photo, setPhoto] = useState<ImagePickerAsset | null>(null);
  const [screenState, setScreenState] = useState<ScreenState>('ready');

  const selectPhoto = async (source: 'camera' | 'library') => {
    try {
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.9,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.9,
          });

      if (result.canceled || !result.assets?.[0]) return;
      setPhoto(result.assets[0]);
      setScreenState('photo');
      await Haptics.selectionAsync();
    } catch {
      Alert.alert('Não foi possível abrir a foto', 'Verifique a permissão da câmera ou da galeria e tente novamente.');
    }
  };

  const analyzePhoto = async () => {
    if (!photo) return;
    setScreenState('analyzing');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Resposta intencionalmente simulada. Este ponto receberá a inferência YOLO/TFLite.
    setTimeout(async () => {
      setScreenState('result');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }, 1500);
  };

  const startOver = () => {
    setPhoto(null);
    setScreenState('ready');
    Haptics.selectionAsync();
  };

  const hasPhoto = Boolean(photo);
  const isResult = screenState === 'result';
  const isAnalyzing = screenState === 'analyzing';

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <View style={styles.brandMark} accessibilityLabel="Urbansense">
            <View style={styles.markRoad} />
            <View style={styles.markDot} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>URBANSENSE</Text>
            <Text style={styles.brandCaption}>VISÃO COMPUTACIONAL</Text>
          </View>
          <View style={styles.demoPill}><View style={styles.demoDot} /><Text style={styles.demoLabel}>DEMO</Text></View>
        </View>

        <View style={styles.headingBlock}>
          <Text style={styles.eyebrow}>ANÁLISE DE PAVIMENTO</Text>
          <Text style={styles.heading}>{hasPhoto ? 'Confira sua foto' : 'Buracos na pista?'}
          </Text>
          <Text style={styles.intro}>
            {hasPhoto
              ? 'Veja como o aplicativo destaca uma área suspeita na imagem.'
              : 'Fotografe a via ou escolha uma imagem para ver a demonstração.'}
          </Text>
        </View>

        {hasPhoto && photo ? (
          <View style={styles.photoCard}>
            <View style={styles.photoFrame}>
              <Image source={{ uri: photo.uri }} style={styles.photo} accessibilityLabel="Foto da pista selecionada" />
              {isResult && (
                <View pointerEvents="none" style={styles.detectionLayer}>
                  <View style={styles.boundingBox}>
                    <View style={[styles.corner, styles.cornerTL]} />
                    <View style={[styles.corner, styles.cornerTR]} />
                    <View style={[styles.corner, styles.cornerBL]} />
                    <View style={[styles.corner, styles.cornerBR]} />
                    <View style={styles.boxLabel}><View style={styles.boxLabelDot} /><Text style={styles.boxLabelText}>ÁREA DE EXEMPLO</Text></View>
                  </View>
                </View>
              )}
              {isAnalyzing && (
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator color={C.lime} size="large" />
                  <Text style={styles.analyzingText}>ANALISANDO IMAGEM</Text>
                  <View style={styles.scanLine} />
                </View>
              )}
              <View style={styles.photoTag}><Text style={styles.photoTagText}>{isResult ? 'MARCAÇÃO ILUSTRATIVA' : 'FOTO SELECIONADA'}</Text></View>
            </View>
            <View style={styles.photoMeta}>
              <View style={styles.metaIcon}><Text style={styles.metaIconText}>▧</Text></View>
              <View style={styles.metaCopy}>
                <Text style={styles.metaTitle} numberOfLines={1}>{photo.fileName || 'Foto da pista'}</Text>
                <Text style={styles.metaSubtitle}>A imagem fica somente neste aparelho</Text>
              </View>
              {!isAnalyzing && <Pressable onPress={startOver} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remover foto e começar novamente"><Text style={styles.removeText}>REMOVER</Text></Pressable>}
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <RoadArtwork />
            <View style={styles.emptyCopy}>
              <Text style={styles.emptyTitle}>Uma foto para começar</Text>
              <Text style={styles.emptyDescription}>Enquadre a pista com boa iluminação. A demonstração mostra como uma detecção será apresentada.</Text>
            </View>
            <View style={styles.privacyRow}><View style={styles.lockIcon}><Text style={styles.lockText}>✓</Text></View><Text style={styles.privacyText}>Sem conta · sem envio · sem histórico</Text></View>
          </View>
        )}

        {isResult ? (
          <View style={styles.resultCard} accessibilityLiveRegion="polite">
            <View style={styles.resultHeader}>
              <View style={styles.resultIcon}><Text style={styles.resultIconText}>!</Text></View>
              <View style={styles.resultHeadingCopy}>
                <Text style={styles.resultOverline}>FEEDBACK DA DEMONSTRAÇÃO</Text>
                <Text style={styles.resultTitle}>Área suspeita destacada</Text>
              </View>
              <View style={styles.mockBadge}><Text style={styles.mockBadgeText}>SIMULADO</Text></View>
            </View>
            <Text style={styles.resultBody}>O contorno amarelo mostra onde o YOLO poderá indicar um possível buraco quando o modelo estiver conectado.</Text>
            <View style={styles.divider} />
            <View style={styles.modelNote}>
              <View style={styles.modelNoteDot} />
              <Text style={styles.modelNoteText}>Esta marcação é ilustrativa. Nenhuma inferência real foi executada.</Text>
            </View>
          </View>
        ) : null}

        {isAnalyzing && (
          <View style={styles.progressCard} accessibilityLiveRegion="polite">
            <View style={styles.progressDot} />
            <View style={styles.progressCopy}><Text style={styles.progressTitle}>Preparando demonstração</Text><Text style={styles.progressDescription}>O modelo YOLO/TFLite ainda não está conectado.</Text></View>
          </View>
        )}

        <View style={styles.actions}>
          {!hasPhoto ? (
            <>
              <ActionButton label="Tirar uma foto" sublabel="Abrir câmera" icon="CAM" primary onPress={() => selectPhoto('camera')} />
              <ActionButton label="Escolher da galeria" sublabel="Usar uma imagem existente" icon="FOTO" onPress={() => selectPhoto('library')} />
            </>
          ) : isResult ? (
            <ActionButton label="Analisar outra foto" sublabel="Começar uma nova demonstração" icon="↻" primary onPress={startOver} />
          ) : (
            <>
              <ActionButton label={isAnalyzing ? 'Gerando demonstração…' : 'Mostrar resultado'} sublabel={isAnalyzing ? 'Aguarde um instante' : 'Ver marcação ilustrativa'} icon={isAnalyzing ? '···' : '→'} primary disabled={isAnalyzing} onPress={analyzePhoto} />
              {!isAnalyzing && <Pressable onPress={() => selectPhoto('library')} style={styles.secondaryTextButton} accessibilityRole="button"><Text style={styles.secondaryText}>Escolher outra foto</Text></Pressable>}
            </>
          )}
        </View>

        <View style={styles.footer}><View style={styles.footerLine} /><Text style={styles.footerText}>PROTÓTIPO DE INTERFACE · MODELO NÃO INTEGRADO</Text><View style={styles.footerLine} /></View>
      </ScrollView>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

function ActionButton({ label, sublabel, icon, primary = false, disabled = false, onPress }: {
  label: string;
  sublabel: string;
  icon: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.actionButton, primary && styles.actionButtonPrimary, disabled && styles.actionButtonDisabled, pressed && !disabled && styles.actionButtonPressed]}
    >
      <View style={[styles.actionIcon, primary && styles.actionIconPrimary]}><Text style={[styles.actionIconText, primary && styles.actionIconTextPrimary]}>{icon}</Text></View>
      <View style={styles.actionCopy}><Text style={[styles.actionTitle, primary && styles.actionTitlePrimary]}>{label}</Text><Text style={[styles.actionSub, primary && styles.actionSubPrimary]}>{sublabel}</Text></View>
      <Text style={[styles.actionArrow, primary && styles.actionArrowPrimary]}>{primary ? '›' : '＋'}</Text>
    </Pressable>
  );
}

function RoadArtwork() {
  return (
    <View style={styles.roadArtwork} accessibilityElementsHidden>
      <View style={styles.roadGlow} />
      <View style={styles.roadSurface}>
        <View style={styles.roadEdgeLeft} /><View style={styles.roadEdgeRight} />
        <View style={styles.roadDashOne} /><View style={styles.roadDashTwo} /><View style={styles.roadDashThree} />
        <View style={styles.artPothole}><View style={styles.artPotholeInner} /></View>
        <View style={styles.artScanFrame}><View style={styles.artScanCornerTL} /><View style={styles.artScanCornerBR} /><View style={styles.artScanPoint} /></View>
      </View>
      <View style={styles.artLabel}><View style={styles.artLabelDot} /><Text style={styles.artLabelText}>VISÃO YOLO</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.background },
  page: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 30 },
  topbar: { flexDirection: 'row', alignItems: 'center', marginBottom: 34 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  markRoad: { width: 11, height: 28, borderRadius: 6, backgroundColor: '#27321B', transform: [{ rotate: '18deg' }] },
  markDot: { position: 'absolute', top: 9, left: 18, width: 3, height: 3, borderRadius: 2, backgroundColor: C.lime },
  brandCopy: { marginLeft: 11 },
  brandName: { color: C.text, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 },
  brandCaption: { color: C.faint, fontSize: 9, fontWeight: '700', letterSpacing: 1.25, marginTop: 3 },
  demoPill: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: '#46513A', borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  demoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.lime },
  demoLabel: { color: C.lime, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  headingBlock: { marginBottom: 23 },
  eyebrow: { color: C.lime, fontSize: 10, fontWeight: '800', letterSpacing: 1.7, marginBottom: 10 },
  heading: { color: C.text, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 },
  intro: { color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 9, maxWidth: 330 },
  emptyCard: { overflow: 'hidden', backgroundColor: C.surface, borderColor: C.line, borderWidth: 1, borderRadius: 22, marginBottom: 21 },
  roadArtwork: { height: 190, backgroundColor: '#283028', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  roadGlow: { position: 'absolute', width: 260, height: 140, backgroundColor: '#3C4838', borderRadius: 100, opacity: 0.42, top: 20, left: -65 },
  roadSurface: { width: '90%', height: 132, borderRadius: 14, backgroundColor: '#30352F', transform: [{ perspective: 300 }, { rotateX: '7deg' }], overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderColor: '#545D51', borderWidth: 1 },
  roadEdgeLeft: { position: 'absolute', left: '15%', width: 1, height: '100%', backgroundColor: '#828B72', opacity: 0.45, transform: [{ rotate: '11deg' }] },
  roadEdgeRight: { position: 'absolute', right: '15%', width: 1, height: '100%', backgroundColor: '#828B72', opacity: 0.45, transform: [{ rotate: '-11deg' }] },
  roadDashOne: { position: 'absolute', width: 3, height: 21, borderRadius: 3, backgroundColor: '#B8C49B', opacity: 0.6, top: 17 },
  roadDashTwo: { position: 'absolute', width: 3, height: 25, borderRadius: 3, backgroundColor: '#B8C49B', opacity: 0.6, top: 54 },
  roadDashThree: { position: 'absolute', width: 3, height: 16, borderRadius: 3, backgroundColor: '#B8C49B', opacity: 0.6, bottom: 8 },
  artPothole: { width: 60, height: 28, borderRadius: 30, backgroundColor: '#151914', borderColor: '#6D7564', borderWidth: 1, position: 'absolute', bottom: 20, right: '25%', transform: [{ rotate: '-9deg' }], alignItems: 'center', justifyContent: 'center' },
  artPotholeInner: { width: 38, height: 12, borderRadius: 20, backgroundColor: '#20251E', opacity: 0.9 },
  artScanFrame: { position: 'absolute', width: 91, height: 62, right: '17%', bottom: 5, borderColor: C.amber, borderWidth: 1, borderRadius: 5, opacity: 0.94 },
  artScanCornerTL: { position: 'absolute', width: 11, height: 11, borderLeftWidth: 2, borderTopWidth: 2, borderColor: C.amber, top: -1, left: -1 },
  artScanCornerBR: { position: 'absolute', width: 11, height: 11, borderRightWidth: 2, borderBottomWidth: 2, borderColor: C.amber, bottom: -1, right: -1 },
  artScanPoint: { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: C.amber, top: -2, right: -2 },
  artLabel: { position: 'absolute', top: 14, right: 18, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: '#171D18', borderColor: '#4A5742', borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  artLabelDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.lime },
  artLabelText: { color: '#D4DEC9', fontSize: 8, fontWeight: '800', letterSpacing: 0.9 },
  emptyCopy: { paddingHorizontal: 18, paddingTop: 18 },
  emptyTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  emptyDescription: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  privacyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 17, paddingHorizontal: 18, paddingVertical: 13, borderTopWidth: 1, borderTopColor: C.line },
  lockIcon: { width: 17, height: 17, borderRadius: 8.5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2C3826', marginRight: 8 },
  lockText: { color: C.lime, fontWeight: '900', fontSize: 10 },
  privacyText: { color: C.muted, fontSize: 11, fontWeight: '600' },
  photoCard: { backgroundColor: C.surface, borderColor: C.line, borderWidth: 1, padding: 8, borderRadius: 20, marginBottom: 18 },
  photoFrame: { height: 238, borderRadius: 14, backgroundColor: '#20251F', overflow: 'hidden', position: 'relative' },
  photo: { width: '100%', height: '100%' },
  photoTag: { position: 'absolute', top: 11, left: 11, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(17,21,16,0.86)', borderWidth: 1, borderColor: 'rgba(215,243,106,0.38)' },
  photoTagText: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: C.lime },
  detectionLayer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  boundingBox: { width: '48%', height: '42%', borderColor: C.amber, borderWidth: 1.5, borderRadius: 3, position: 'relative' },
  corner: { width: 14, height: 14, borderColor: C.amber, position: 'absolute' },
  cornerTL: { top: -2, left: -2, borderTopWidth: 3, borderLeftWidth: 3 },
  cornerTR: { top: -2, right: -2, borderTopWidth: 3, borderRightWidth: 3 },
  cornerBL: { bottom: -2, left: -2, borderBottomWidth: 3, borderLeftWidth: 3 },
  cornerBR: { bottom: -2, right: -2, borderBottomWidth: 3, borderRightWidth: 3 },
  boxLabel: { position: 'absolute', bottom: '100%', left: -1, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.amber, paddingHorizontal: 7, paddingVertical: 5, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  boxLabelDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#3F321A' },
  boxLabelText: { fontSize: 8, fontWeight: '900', letterSpacing: 0.6, color: '#332712' },
  analyzingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,16,12,0.72)', alignItems: 'center', justifyContent: 'center', gap: 11 },
  analyzingText: { color: C.lime, fontWeight: '800', letterSpacing: 1.4, fontSize: 10 },
  scanLine: { position: 'absolute', height: 1, width: '76%', top: '53%', backgroundColor: C.lime, opacity: 0.58 },
  photoMeta: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 11, paddingBottom: 3 },
  metaIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#2B3328', alignItems: 'center', justifyContent: 'center' },
  metaIconText: { color: C.lime, fontSize: 17 },
  metaCopy: { marginLeft: 9, flex: 1 },
  metaTitle: { color: C.text, fontSize: 11, fontWeight: '700' },
  metaSubtitle: { color: C.faint, fontSize: 10, marginTop: 3 },
  removeText: { color: C.faint, fontSize: 8, letterSpacing: 0.8, fontWeight: '800', padding: 4 },
  resultCard: { backgroundColor: '#29271F', borderWidth: 1, borderColor: '#625438', borderRadius: 18, padding: 16, marginBottom: 18 },
  resultHeader: { flexDirection: 'row', alignItems: 'center' },
  resultIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#493B21', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  resultIconText: { color: C.amber, fontSize: 19, fontWeight: '900' },
  resultHeadingCopy: { flex: 1 },
  resultOverline: { color: C.amber, fontSize: 8, fontWeight: '800', letterSpacing: 1.1 },
  resultTitle: { color: C.text, fontWeight: '700', fontSize: 14, marginTop: 3 },
  mockBadge: { paddingVertical: 5, paddingHorizontal: 7, borderRadius: 6, borderWidth: 1, borderColor: '#725C32' },
  mockBadgeText: { color: C.amber, fontWeight: '800', fontSize: 7, letterSpacing: 0.8 },
  resultBody: { color: '#C4C0B4', fontSize: 12, lineHeight: 18, marginTop: 14 },
  divider: { height: 1, backgroundColor: '#514834', marginVertical: 13 },
  modelNote: { flexDirection: 'row', alignItems: 'flex-start' },
  modelNoteDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.amber, marginTop: 5, marginRight: 8 },
  modelNoteText: { flex: 1, color: '#D1C29F', fontSize: 10, lineHeight: 15 },
  progressCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 17 },
  progressDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.lime, marginRight: 11 },
  progressCopy: { flex: 1 },
  progressTitle: { color: C.text, fontSize: 12, fontWeight: '700' },
  progressDescription: { color: C.muted, fontSize: 10, marginTop: 3 },
  actions: { gap: 10, marginTop: 1 },
  actionButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, minHeight: 65, borderWidth: 1, borderColor: C.line, borderRadius: 15, paddingHorizontal: 13 },
  actionButtonPrimary: { backgroundColor: C.lime, borderColor: C.lime },
  actionButtonDisabled: { opacity: 0.65 },
  actionButtonPressed: { transform: [{ scale: 0.99 }], opacity: 0.86 },
  actionIcon: { width: 37, height: 37, borderRadius: 11, backgroundColor: C.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  actionIconPrimary: { backgroundColor: '#C7E55A' },
  actionIconText: { color: C.text, fontSize: 8, fontWeight: '900', letterSpacing: 0.3 },
  actionIconTextPrimary: { color: '#27321B' },
  actionCopy: { flex: 1, marginLeft: 11 },
  actionTitle: { color: C.text, fontSize: 13, fontWeight: '700' },
  actionTitlePrimary: { color: '#1D2614' },
  actionSub: { color: C.muted, fontSize: 10, marginTop: 4 },
  actionSubPrimary: { color: '#39472A' },
  actionArrow: { color: C.faint, fontSize: 19, marginLeft: 8 },
  actionArrowPrimary: { color: '#27321B', fontSize: 24 },
  secondaryTextButton: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 9 },
  secondaryText: { color: C.muted, fontSize: 11, fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 25 },
  footerLine: { height: 1, backgroundColor: '#293029', flex: 1 },
  footerText: { color: C.faint, fontSize: 7, letterSpacing: 1.1, fontWeight: '700' },
});
