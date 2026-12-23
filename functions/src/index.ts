import { setGlobalOptions } from 'firebase-functions/v2';
import { onCall } from 'firebase-functions/v2/https';

// كل الدوال في منطقة الدمام (قرار المعمارية، القسم 14)
setGlobalOptions({ region: 'me-central2', maxInstances: 10 });

// دالة فحص بسيطة للتأكد أن سلسلة البناء والمحاكي تعمل.
// تُستبدل في مرحلة المستندات بدوال الاعتماد والتدقيق.
export const ping = onCall(() => ({ ok: true, region: 'me-central2' }));
