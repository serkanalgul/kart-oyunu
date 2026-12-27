// Ortak rekor tablosu. Boş bırakılırsa kayıtlar yalnız telefonda durur.
// Supabase > Project Settings > API: "Project URL" ve herkese açık anahtar (publishable / anon). Gizli "service_role" anahtarı BURAYA YAZILMAZ.
// Bilgisayardaki denemeler gerçek tabloya yazmasın: yerel adreste kapalı, ?canli=1 ile açılır.
const yerel = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !new URLSearchParams(location.search).has('canli');
export const config = yerel ? { url: '', key: '' } : { url: 'https://uifiniwtnxmsjgtmmmie.supabase.co', key: 'sb_publishable_YyjXFLj-B_3cfkTAQrhKKA_reIBi9hw' };
