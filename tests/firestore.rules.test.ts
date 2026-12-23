import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

// مستخدم مسجّل داخل مؤسسة بدور محدد (claims كما يضبطها الخادم)
const as = (uid: string, orgId: string, role: string) =>
  env.authenticatedContext(uid, { orgId, role }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ic-test',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8') },
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'orgs/orgA'), { status: 'active' });
    await setDoc(doc(db, 'orgs/orgB'), { status: 'active' });
    await setDoc(doc(db, 'orgs/orgF'), { status: 'frozen' });

    await setDoc(doc(db, 'orgs/orgA/members/emp1'), { deptIds: ['hr'] });
    await setDoc(doc(db, 'orgs/orgA/members/emp2'), { deptIds: ['it'] });
    await setDoc(doc(db, 'orgs/orgA/members/mgr1'), { deptIds: ['hr'] });
    await setDoc(doc(db, 'orgs/orgA/members/mgr2'), { deptIds: ['it'] });

    await setDoc(doc(db, 'orgs/orgA/documents/doc_all'), { orgId: 'orgA', audience: 'all', audienceDeptIds: [] });
    await setDoc(doc(db, 'orgs/orgA/documents/doc_hr'), { orgId: 'orgA', audience: 'depts', audienceDeptIds: ['hr'] });
    await setDoc(doc(db, 'orgs/orgB/documents/doc_b'), { orgId: 'orgB', audience: 'all', audienceDeptIds: [] });
    await setDoc(doc(db, 'orgs/orgF/documents/d1'), { orgId: 'orgF', audience: 'all', audienceDeptIds: [] });

    await setDoc(doc(db, 'orgs/orgA/documents/doc_all/versions/v1'), {
      orgId: 'orgA', number: 1, status: 'approved', authorUid: 'author1', lastEditedBy: 'author1',
    });
    await setDoc(doc(db, 'orgs/orgA/documents/doc_all/versions/v2'), {
      orgId: 'orgA', number: 2, status: 'draft', authorUid: 'author1', lastEditedBy: 'author1', content: 'x',
    });
    await setDoc(doc(db, 'orgs/orgA/documents/doc_hr/versions/v1'), {
      orgId: 'orgA', number: 1, status: 'approved', authorUid: 'author1', lastEditedBy: 'author1',
    });
    await setDoc(doc(db, 'orgs/orgA/documents/doc_hr/versions/v2'), {
      orgId: 'orgA', number: 2, status: 'in_review', authorUid: 'author1', lastEditedBy: 'author1',
    });
    await setDoc(doc(db, 'orgs/orgF/documents/d1/versions/v1'), {
      orgId: 'orgF', number: 1, status: 'draft', authorUid: 'author1', lastEditedBy: 'author1', content: 'x',
    });

    await setDoc(doc(db, 'orgs/orgA/auditLogs/a1'), { action: 'document.create' });
    await setDoc(doc(db, 'orgs/orgA/users/emp1/notifications/n1'), { title: 'مرحباً', readAt: null });
  });
});

describe('عزل المؤسسات', () => {
  it('يرفض المستخدم غير المسجّل', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'orgs/orgA/documents/doc_all')));
  });
  it('يمنع مستخدم مؤسسة من قراءة مستندات مؤسسة أخرى', async () => {
    await assertFails(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgB/documents/doc_b')));
  });
  it('يسمح بقراءة مستند الجمهور العام داخل المؤسسة', async () => {
    await assertSucceeds(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all')));
  });
});

describe('الرؤية بحسب القسم', () => {
  it('يرى موظف القسم المستهدف مستند قسمه', async () => {
    await assertSucceeds(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_hr')));
  });
  it('لا يرى موظف قسم آخر مستند قسم غيره', async () => {
    await assertFails(getDoc(doc(as('emp2', 'orgA', 'employee'), 'orgs/orgA/documents/doc_hr')));
  });
  it('يرى المدير كل مستندات مؤسسته', async () => {
    await assertSucceeds(getDoc(doc(as('admin1', 'orgA', 'admin'), 'orgs/orgA/documents/doc_hr')));
  });
  it('لا يرى موظف قسم آخر الإصدار المعتمد لمستند لا يخصه', async () => {
    await assertFails(getDoc(doc(as('emp2', 'orgA', 'employee'), 'orgs/orgA/documents/doc_hr/versions/v1')));
  });
  it('يرى الموظف الإصدار المعتمد لمستند عام', async () => {
    await assertSucceeds(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v1')));
  });
});

describe('المسودات والمراجعة', () => {
  it('لا يرى الموظف مسودة غيره', async () => {
    await assertFails(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v2')));
  });
  it('يرى الكاتب مسودته', async () => {
    await assertSucceeds(getDoc(doc(as('author1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v2')));
  });
  it('يرى مشرف القسم المستهدف إصداراً قيد المراجعة', async () => {
    await assertSucceeds(getDoc(doc(as('mgr1', 'orgA', 'dept_manager'), 'orgs/orgA/documents/doc_hr/versions/v2')));
  });
  it('لا يرى مشرف قسم آخر إصداراً قيد المراجعة', async () => {
    await assertFails(getDoc(doc(as('mgr2', 'orgA', 'dept_manager'), 'orgs/orgA/documents/doc_hr/versions/v2')));
  });
  it('يعدّل الكاتب مسودته', async () => {
    await assertSucceeds(
      updateDoc(doc(as('author1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v2'), {
        content: 'y', lastEditedBy: 'author1',
      }),
    );
  });
  it('لا يستطيع الكاتب تغيير حالة الإصدار بنفسه', async () => {
    await assertFails(
      updateDoc(doc(as('author1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v2'), {
        status: 'approved', lastEditedBy: 'author1',
      }),
    );
  });
  it('لا يعدّل غير الكاتب المسودة', async () => {
    await assertFails(
      updateDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v2'), {
        content: 'z', lastEditedBy: 'emp1',
      }),
    );
  });
  it('لا يعدَّل إصدار معتمد حتى من كاتبه', async () => {
    await assertFails(
      updateDoc(doc(as('author1', 'orgA', 'employee'), 'orgs/orgA/documents/doc_all/versions/v1'), {
        content: 'z', lastEditedBy: 'author1',
      }),
    );
  });
  it('تمنع المؤسسة المجمّدة تعديل المسودات', async () => {
    await assertFails(
      updateDoc(doc(as('author1', 'orgF', 'employee'), 'orgs/orgF/documents/d1/versions/v1'), {
        content: 'y', lastEditedBy: 'author1',
      }),
    );
  });
});

describe('سجل التدقيق والكتابة المباشرة', () => {
  it('لا يكتب أي عميل في سجل التدقيق حتى المدير', async () => {
    await assertFails(setDoc(doc(as('admin1', 'orgA', 'admin'), 'orgs/orgA/auditLogs/a2'), { action: 'x' }));
  });
  it('يقرأ المدير سجل التدقيق ولا يقرؤه الموظف', async () => {
    await assertSucceeds(getDoc(doc(as('admin1', 'orgA', 'admin'), 'orgs/orgA/auditLogs/a1')));
    await assertFails(getDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/auditLogs/a1')));
  });
  it('لا يعدّل المدير مستنداً مباشرة من العميل', async () => {
    await assertFails(updateDoc(doc(as('admin1', 'orgA', 'admin'), 'orgs/orgA/documents/doc_all'), { audience: 'depts' }));
  });
});

describe('إشعارات المستخدم', () => {
  it('يعلّم صاحب الإشعار إشعاره مقروءاً', async () => {
    await assertSucceeds(updateDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/users/emp1/notifications/n1'), { readAt: new Date() }));
  });
  it('لا يغيّر صاحب الإشعار حقولاً أخرى', async () => {
    await assertFails(updateDoc(doc(as('emp1', 'orgA', 'employee'), 'orgs/orgA/users/emp1/notifications/n1'), { title: 'تلاعب' }));
  });
  it('لا يقرأ مستخدم إشعارات غيره', async () => {
    await assertFails(getDoc(doc(as('emp2', 'orgA', 'employee'), 'orgs/orgA/users/emp1/notifications/n1')));
  });
});
