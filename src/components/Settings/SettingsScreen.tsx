import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import type { RootState } from '../../state/store';
import { AppSettingsService } from '../../services/appSettingsService';
import { ShopProfileService } from '../../services/shopProfileService';
import { BackupService } from '../../utils/backupService';

import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const SettingsScreen: React.FC = () => {
    const { session } = useSelector((s: RootState) => s.auth);

    const [allowExpiredSale, setAllowExpiredSale] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);

    const restoreInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const value = await AppSettingsService.getBoolean('allow_expired_sale', false);
                if (!mounted) return;
                setAllowExpiredSale(value);
            } catch (e: any) {
                if (!mounted) return;
                setError(e?.message || 'Failed to load settings');
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const sessionModeLabel = useMemo(() => {
        if (!session) return 'UNKNOWN';
        return session.is_offline_session ? 'OFFLINE' : 'ONLINE';
    }, [session]);

    const toggleAllowExpiredSale = async () => {
        setError(null);
        setStatus(null);
        const next = !allowExpiredSale;
        setAllowExpiredSale(next);

        setIsLoading(true);
        try {
            await AppSettingsService.setBoolean('allow_expired_sale', next, 'SALES');
            setStatus('Saved');
        } catch (e: any) {
            setAllowExpiredSale(!next);
            setError(e?.message || 'Failed to save');
        } finally {
            setIsLoading(false);
        }
    };

    const exportBackup = async () => {
        setError(null);
        setStatus(null);
        setIsLoading(true);
        try {
            const blob = await BackupService.exportData();
            BackupService.downloadBackup(blob);
            setStatus('Backup exported');
        } catch (e: any) {
            setError(e?.message || 'Export failed');
        } finally {
            setIsLoading(false);
        }
    };

    const requestRestore = () => {
        setError(null);
        setStatus(null);
        restoreInputRef.current?.click();
    };

    const onRestoreFileSelected = async (file: File | null) => {
        setError(null);
        setStatus(null);
        if (!file) return;

        const ok = window.confirm('Restore will overwrite local data and reload the app. Continue?');
        if (!ok) return;

        setIsLoading(true);
        try {
            await BackupService.restoreData(file);
        } catch (e: any) {
            setError(e?.message || 'Restore failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col gap-8 animate-slideIn select-none">
            <div className="flex justify-between items-end gap-6 flex-wrap">
                <div className="space-y-1">
                    <h2 className="text-billing-total font-black text-foreground-strong tracking-tighter uppercase italic leading-none">Settings</h2>
                    <p className="text-muted text-sm font-black uppercase tracking-widest">F8 • System configuration</p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={session?.is_offline_session ? 'warning' : 'success'}>{sessionModeLabel}</Badge>
                </div>
            </div>

            {(error || status) && (
                <div
                    className={`${error ? 'bg-danger/10 border-danger text-danger' : 'bg-success/10 border-success text-success'} border-2 px-4 py-3 rounded-md font-black uppercase tracking-widest text-xs`}
                >
                    {error ?? status}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                <div className="bg-surface border-2 border-border rounded-2xl p-6 flex flex-col gap-4 col-span-1 xl:col-span-2">
                    <MedicalProfileCard />
                </div>

                <div className="bg-surface border-2 border-border rounded-2xl p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div className="text-heading font-black uppercase tracking-widest text-foreground-strong">Sales Rules</div>
                        <Badge variant="primary">Live</Badge>
                    </div>

                    <div className="bg-surface-elevated border-2 border-border rounded-xl p-5 flex items-center justify-between gap-4">
                        <div>
                            <div className="text-label font-black uppercase tracking-widest text-muted">Allow Expired Sale</div>
                            <div className="text-xs font-black uppercase tracking-widest text-muted mt-1">
                                Controls FEFO allocation behavior
                            </div>
                        </div>
                        <Button
                            variant={allowExpiredSale ? 'danger' : 'secondary'}
                            onClick={toggleAllowExpiredSale}
                            disabled={isLoading}
                        >
                            {allowExpiredSale ? 'ON' : 'OFF'}
                        </Button>
                    </div>
                </div>

                <div className="bg-surface border-2 border-border rounded-2xl p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div className="text-heading font-black uppercase tracking-widest text-foreground-strong">Backup</div>
                        <Badge variant="warning">Manual</Badge>
                    </div>

                    <div className="bg-surface-elevated border-2 border-border rounded-xl p-5 flex flex-col gap-4">
                        <div className="text-xs font-black uppercase tracking-widest text-muted">
                            Export creates a JSON backup. Restore overwrites local data and reloads.
                        </div>

                        <div className="flex items-center gap-2">
                            <Button variant="primary" onClick={exportBackup} isLoading={isLoading}>
                                Export
                            </Button>
                            <Button variant="danger" onClick={requestRestore} disabled={isLoading}>
                                Restore
                            </Button>
                            <input
                                ref={restoreInputRef}
                                type="file"
                                accept="application/json,.json"
                                className="hidden"
                                onChange={e => onRestoreFileSelected(e.target.files?.[0] ?? null)}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Sub-component for Medical Profile to keep main component clean
const MedicalProfileCard = () => {
    const [profile, setProfile] = useState<any>(null); // Use ShopProfile type
    const [isEditingPhone, setIsEditingPhone] = useState(false);
    const [phoneDraft, setPhoneDraft] = useState('');
    const [loading, setLoading] = useState(false);
    const logoInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        ShopProfileService.getShopProfileLocal()
            .then(p => {
                setProfile(p);
                setPhoneDraft(p.phone_number);
            })
            .catch(err => console.error("Profile load failed", err));
    }, []);

    const handleSavePhone = async () => {
        setLoading(true);
        try {
            await ShopProfileService.updatePhoneNumber(phoneDraft);
            const updated = await ShopProfileService.getShopProfileLocal();
            setProfile(updated);
            setIsEditingPhone(false);
        } catch (err) {
            alert("Failed to save phone number");
        } finally {
            setLoading(false);
        }
    };

    const handleLogoSelect = async (file: File | null) => {
        if (!file) return;

        // Limit size to 2MB
        if (file.size > 2 * 1024 * 1024) {
            alert('Logo too large. Max 2MB allowed.');
            return;
        }

        setLoading(true);
        try {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const base64 = e.target?.result as string;
                if (base64) {
                    await ShopProfileService.updateLogo(base64);
                    const updated = await ShopProfileService.getShopProfileLocal();
                    setProfile(updated);
                }
            };
            reader.readAsDataURL(file);
        } catch (err) {
            console.error("Logo upload failed", err);
            alert("Failed to update logo");
        } finally {
            setLoading(false);
        }
    };

    if (!profile) {
        return (
            <div className="p-4 text-muted flex flex-col gap-2 items-start">
                <div>No Profile Data Found locally.</div>
                <button
                    onClick={() => {
                        setLoading(true);
                        ShopProfileService.syncShopProfile()
                            .then(p => setProfile(p))
                            .catch(err => alert("Sync Failed: " + err.message))
                            .finally(() => setLoading(false));
                    }}
                    disabled={loading}
                    className="text-primary font-black underline"
                >
                    {loading ? 'Syncing...' : 'Sync from Online'}
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div
                        className="relative w-16 h-16 rounded-full border-2 border-border bg-surface-elevated overflow-hidden group cursor-pointer"
                        onClick={() => logoInputRef.current?.click()}
                    >
                        {profile.logo_url ? (
                            <img src={profile.logo_url} alt="Logo" className="w-full h-full object-contain" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl">🏥</div>
                        )}
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-[8px] font-black uppercase text-white tracking-widest text-center px-1">Change Logo</span>
                        </div>
                    </div>
                    <input
                        ref={logoInputRef}
                        type="file"
                        className="hidden"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleLogoSelect(e.target.files?.[0] || null)}
                    />

                    <div>
                        <div className="text-heading font-black uppercase tracking-widest text-foreground-strong">
                            {profile.medical_name}
                        </div>
                        <div className="text-xs font-bold text-muted uppercase tracking-widest">
                            {profile.verified ? '✅ Verified Business' : '⚠️ Unverified'}
                        </div>
                    </div>
                </div>
                <Badge variant={profile.verified ? 'success' : 'warning'}>
                    {profile.verified ? 'Online' : 'Offline Mode'}
                </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* LEGAL (LOCKED) */}
                <div className="space-y-4">
                    <h4 className="text-xs font-black text-muted uppercase tracking-widest border-b border-border pb-2">Legal Identity (Locked)</h4>

                    <div>
                        <div className="text-[10px] font-bold text-muted uppercase">Owner / License Holder</div>
                        <div className="font-bold text-foreground">{profile.owner_name}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="text-[10px] font-bold text-muted uppercase">GST Number</div>
                            <div className="font-mono text-sm font-bold text-foreground">{profile.gst_number}</div>
                        </div>
                        <div>
                            <div className="text-[10px] font-bold text-muted uppercase">Drug License</div>
                            <div className="font-mono text-sm font-bold text-foreground">{profile.drug_license_number}</div>
                        </div>
                    </div>
                </div>

                {/* CONTACT & ADDRESS */}
                <div className="space-y-4">
                    <h4 className="text-xs font-black text-muted uppercase tracking-widest border-b border-border pb-2">Location & Contact</h4>

                    <div>
                        <div className="text-[10px] font-bold text-muted uppercase">Registered Address</div>
                        <div className="font-medium text-foreground text-sm opacity-80">
                            {profile.address_line_1}<br />
                            {profile.address_line_2 && <>{profile.address_line_2}<br /></>}
                            {profile.city}, {profile.state} - {profile.pincode}
                        </div>
                    </div>

                    <div className="bg-surface-elevated p-3 rounded-lg border border-border">
                        <div className="flex justify-between items-center mb-1">
                            <div className="text-[10px] font-bold text-muted uppercase">Customer Support Phone</div>
                            {!isEditingPhone ? (
                                <button
                                    onClick={() => setIsEditingPhone(true)}
                                    className="text-[10px] font-black text-primary uppercase hover:underline"
                                >
                                    Edit
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleSavePhone}
                                        disabled={loading}
                                        className="text-[10px] font-black text-success uppercase hover:underline"
                                    >
                                        Save
                                    </button>
                                    <button
                                        onClick={() => setIsEditingPhone(false)}
                                        className="text-[10px] font-black text-muted uppercase hover:underline"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>

                        {isEditingPhone ? (
                            <input
                                className="w-full bg-surface border border-border px-2 py-1 font-mono font-bold"
                                value={phoneDraft}
                                onChange={e => setPhoneDraft(e.target.value)}
                            />
                        ) : (
                            <div className="font-mono text-lg font-black text-foreground-strong tracking-wide">
                                {profile.phone_number}
                            </div>
                        )}
                    </div>
                </div>


            </div>
        </div>
    );
};
