import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';

const CONDITIONS = ['good', 'warning', 'critical', 'unclear'];
const DAMAGE_CLASSES = ['crack', 'dent', 'glass_shatter', 'lamp_broken', 'normal', 'scratch', 'tire_flat'];

export default function ReviewScreen({ task, component, aiResult, imagePath, onConfirm, onRetake }) {
  const initialData = aiResult?.data || {};
  const confidence = aiResult?.confidence || 'low';
  const isMock = Boolean(aiResult?.isMock);
  const asPercent = (value) => {
    const number = Number(value) || 0;
    return Math.round(number <= 1 ? number * 100 : number);
  };

  const [registrationNumber, setRegistrationNumber] = useState(
    initialData.registration_number || '',
  );
  const [odometerKm, setOdometerKm] = useState(
    initialData.km !== null && initialData.km !== undefined ? String(initialData.km) : '',
  );
  const [condition, setCondition] = useState(initialData.condition || (task === 'component' ? 'unclear' : ''));
  const [recommendation, setRecommendation] = useState(initialData.recommendation || '');
  const [serviceDate, setServiceDate] = useState(initialData.service_date || '');
  const [totalCost, setTotalCost] = useState(
    initialData.total_cost !== null && initialData.total_cost !== undefined
      ? String(initialData.total_cost)
      : '',
  );
  const [finalClass, setFinalClass] = useState(
    initialData.final_class || initialData.predicted_class || 'normal',
  );

  const handleConfirm = () => {
    let confirmedData = { ...initialData };

    if (task === 'plate') {
      confirmedData = { registration_number: registrationNumber.trim().toUpperCase() || null };
    } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    } else if (task === 'odometer') {
      const parsed = Number(odometerKm);
      confirmedData = { km: Number.isFinite(parsed) && odometerKm.trim() ? parsed : null };
    } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    } else if (task === 'component') {
      confirmedData = {
        ...initialData,
        component: component || initialData.component,
        condition,
        recommendation: recommendation.trim() || null,
      } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    };
    } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    } else if (task === 'bill') {
      const parsedCost = Number(totalCost);
      confirmedData = {
        ...initialData,
        service_date: serviceDate.trim() || null,
        total_cost: Number.isFinite(parsedCost) && totalCost.trim() ? parsedCost : null,
      } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    };
    } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    }

    onConfirm({
      ok: true,
      task,
      data: confirmedData,
      confidence,
      image_path: imagePath || null,
      isMock,
    } else if (task === 'damage') {
      confirmedData = {
        predicted_class: initialData.predicted_class || finalClass,
        damage_confidence: initialData.damage_confidence ?? 0,
        mechanic_confirmed: true,
        final_class: finalClass,
      };
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Review AI Result</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Confidence: {confidence.toUpperCase()}</Text>
        </View>
      </View>

      {isMock && (
        <View style={styles.mockBanner}>
          <Text style={styles.mockText}>MOCK MODE ACTIVE — Not real AI output</Text>
        </View>
      )}

      {(confidence === 'low' || (task === 'component' && condition === 'unclear')) && (
        <View style={styles.warnBanner}>
          <Text style={styles.warnText}>
            Photo may be unclear or low-confidence. Please verify or retake before confirming.
          </Text>
        </View>
      )}

      {task === 'plate' && (
        <View style={styles.field}>
          <Text style={styles.label}>Registration Number</Text>
          <TextInput
            style={styles.input}
            value={registrationNumber}
            onChangeText={setRegistrationNumber}
            placeholder="e.g. GJ01AB1234"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
          />
        </View>
      )}

      {task === 'odometer' && (
        <View style={styles.field}>
          <Text style={styles.label}>Odometer (km)</Text>
          <TextInput
            style={styles.input}
            value={odometerKm}
            onChangeText={setOdometerKm}
            placeholder="e.g. 42850"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
          />
        </View>
      )}

      {task === 'component' && (
        <View style={styles.field}>
          <Text style={styles.label}>Component: {component}</Text>
          <View style={styles.chipRow}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, condition === c && styles.chipActive]}
                onPress={() => setCondition(c)}
              >
                <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>
                  {c.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 14 }]}>Recommendation</Text>
          <TextInput
            style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
            value={recommendation}
            onChangeText={setRecommendation}
            placeholder="Mechanic recommendation..."
            placeholderTextColor={colors.textMuted}
            multiline
          />
        </View>
      )}

      {task === 'bill' && (
        <View style={styles.field}>
          <Text style={styles.label}>Service Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={serviceDate}
            onChangeText={setServiceDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={[styles.label, { marginTop: 12 }]}>Total Cost</Text>
          <TextInput
            style={styles.input}
            value={totalCost}
            onChangeText={setTotalCost}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
          />
        </View>
      )}

      {task === 'damage' && (
        <View style={styles.field}>
          <Text style={styles.label}>Detected Vehicle Damage</Text>
          {!!initialData.summary && <Text style={styles.damageHint}>{initialData.summary}</Text>}
          {initialData.topConfidence !== undefined && (
            <Text style={styles.damageHint}>Top confidence: {asPercent(initialData.topConfidence)}%</Text>
          )}
          {Array.isArray(initialData.predictions) && initialData.predictions.length > 0 ? (
            initialData.predictions.map((prediction, index) => (
              <View key={`${prediction.class}-${index}`} style={styles.damageRow}>
                <View style={styles.damageCopy}>
                  <Text style={styles.damageClass}>
                    {String(prediction.class || 'Damage').replace(/[_-]+/g, ' ')}
                  </Text>
                  <Text style={styles.damageConfidence}>
                    {asPercent(prediction.confidence)}% confidence
                  </Text>
                </View>
                <Text style={styles.damageBox}>
                  Box {Math.round(prediction.x)}, {Math.round(prediction.y)} ·{' '}
                  {Math.round(prediction.width)} × {Math.round(prediction.height)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyDamage}>No damage was detected. Verify the photo before confirming.</Text>
          )}
          <Text style={styles.damageHint}>Please verify all detections before confirming.</Text>
        </View>
      )}

      {task === 'damage' && (
        <View style={styles.field}>
          <Text style={styles.label}>
            AI Prediction: {initialData.predicted_class || '—'} ({Math.round((initialData.damage_confidence ?? 0) * 100)}%)
          </Text>
          <Text style={[styles.label, { marginTop: 10 }]}>Confirm or Change Damage Class</Text>
          <View style={styles.chipRow}>
            {DAMAGE_CLASSES.map((cls) => (
              <TouchableOpacity
                key={cls}
                style={[styles.chip, finalClass === cls && styles.chipActive]}
                onPress={() => setFinalClass(cls)}
              >
                <Text style={[styles.chipText, finalClass === cls && styles.chipTextActive]}>
                  {cls.replace('_', ' ').toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.retakeBtn} onPress={onRetake}>
          <Text style={styles.retakeText}>Retake Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmText}>Confirm & Save</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: colors.background, flexGrow: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.primaryLight },
  mockBanner: { padding: 10, borderRadius: 10, backgroundColor: '#f59e0b20', borderWidth: 1, borderColor: colors.warning, marginBottom: 12 },
  mockText: { color: colors.warning, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  warnBanner: { padding: 10, borderRadius: 10, backgroundColor: '#f43f5e15', borderWidth: 1, borderColor: colors.danger, marginBottom: 12 },
  warnText: { color: '#fda4af', fontSize: 12 },
  field: { marginBottom: 16 },
  damageRow: { padding: 12, marginBottom: 8, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder },
  damageCopy: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  damageClass: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '700', textTransform: 'capitalize' },
  damageConfidence: { color: colors.primaryLight, fontSize: 12, fontWeight: '700' },
  damageBox: { marginTop: 6, color: colors.textMuted, fontSize: 12 },
  emptyDamage: { color: colors.text, fontSize: 13, lineHeight: 19 },
  damageHint: { marginTop: 8, color: colors.textMuted, fontSize: 12 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase' },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 12, padding: 12, color: colors.text, fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  chipTextActive: { color: '#020617' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  retakeBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center' },
  retakeText: { color: colors.text, fontWeight: '700', fontSize: 13 },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  confirmText: { color: '#020617', fontWeight: '800', fontSize: 13 },
});
