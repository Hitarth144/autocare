import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Platform,
} from 'react-native';
import { colors } from '../../theme/colors';
import { dataStore } from '../../services/dataStore';

export default function VehicleSearchScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsub = dataStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const vehicles = dataStore.getVehicles({ query: search, includeArchived });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header with Title and Register Button */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Vehicle Registry</Text>
            <Text style={styles.subtitle}>
              Search by registration number, model, owner, or mobile.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.registerBtn}
            onPress={() => navigation.navigate('RegisterVehicle')}
          >
            <Text style={styles.registerBtnText}>+ Register</Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <TextInput
          style={styles.searchBar}
          placeholder="e.g. GJ-01-AB, Creta, Rajesh, or 987654..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="characters"
        />

        {/* Filter Toggle */}
        <View style={styles.filterRow}>
          <Text style={styles.countText}>
            Found {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'}
          </Text>
          <TouchableOpacity
            style={[styles.archiveToggle, includeArchived && styles.archiveToggleActive]}
            onPress={() => setIncludeArchived((v) => !v)}
          >
            <Text
              style={[
                styles.archiveToggleText,
                includeArchived && styles.archiveToggleTextActive,
              ]}
            >
              {includeArchived ? '✓ Showing Archived' : 'Show Archived'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Vehicle List */}
        <ScrollView contentContainerStyle={styles.list}>
          {vehicles.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No matching vehicles</Text>
              <Text style={styles.emptySub}>
                Try adjusting your search terms or register this vehicle.
              </Text>
              <TouchableOpacity
                style={styles.emptyRegisterBtn}
                onPress={() => navigation.navigate('RegisterVehicle')}
              >
                <Text style={styles.emptyRegisterBtnText}>Register New Vehicle</Text>
              </TouchableOpacity>
            </View>
          ) : (
            vehicles.map((car) => {
              const inspections = dataStore.getInspections({ vehicleId: car.id });
              const latestInsp = inspections.find((i) => i.status !== 'VOIDED');
              const hasCriticalAlert = latestInsp?.alerts && latestInsp.alerts.length > 0;

              return (
                <TouchableOpacity
                  key={car.id}
                  style={[styles.card, hasCriticalAlert && styles.cardAlert]}
                  onPress={() =>
                    navigation.navigate('VehicleProfile', { vehicleId: car.id })
                  }
                >
                  <View style={styles.cardTop}>
                    <View style={styles.regBadge}>
                      <Text style={styles.reg}>{car.regNumber}</Text>
                    </View>

                    {car.isArchived ? (
                      <View style={styles.archivedPill}>
                        <Text style={styles.archivedPillText}>ARCHIVED</Text>
                      </View>
                    ) : latestInsp?.overallHealth != null ? (
                      <View
                        style={[
                          styles.healthBadge,
                          {
                            borderColor:
                              latestInsp.overallHealth >= 80
                                ? colors.success
                                : latestInsp.overallHealth >= 50
                                ? colors.warning
                                : colors.danger,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.healthText,
                            {
                              color:
                                latestInsp.overallHealth >= 80
                                  ? colors.success
                                  : latestInsp.overallHealth >= 50
                                  ? colors.warning
                                  : colors.danger,
                            },
                          ]}
                        >
                          {latestInsp.overallHealth}% Health
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.uninspectedBadge}>
                        <Text style={styles.uninspectedText}>Uninspected</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.model}>
                    {car.manufacturer} {car.model} {car.variant ? `• ${car.variant}` : ''} ({car.year})
                  </Text>
                  <Text style={styles.owner}>
                    Owner: {car.ownerName} • {car.ownerPhone}
                  </Text>
                  <Text style={styles.odoText}>
                    Odometer: {car.odometerKm.toLocaleString()} km • {car.fuelType}
                  </Text>

                  {hasCriticalAlert && (
                    <View style={styles.alertPill}>
                      <Text style={styles.alertText}>
                        ⚠️ {latestInsp.alerts[0].title}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  registerBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  registerBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBar: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.text,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  countText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  archiveToggle: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#1e293b',
  },
  archiveToggleActive: {
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
  },
  archiveToggleText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  archiveToggleTextActive: {
    color: colors.danger,
  },
  list: {
    gap: 10,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardAlert: {
    borderColor: 'rgba(244, 63, 94, 0.4)',
    backgroundColor: 'rgba(244, 63, 94, 0.06)',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  regBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  reg: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryLight,
    letterSpacing: 0.5,
  },
  healthBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(2, 132, 199, 0.1)',
  },
  healthText: {
    fontSize: 11,
    fontWeight: '700',
  },
  uninspectedBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  uninspectedText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  archivedPill: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  archivedPillText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: '800',
  },
  model: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '700',
    marginTop: 2,
  },
  owner: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  odoText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  alertPill: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  alertText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  emptyRegisterBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyRegisterBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
});
