import Activity from '../models/Activity.js';
import Staff from '../models/Staff.js';
import { mailer } from '../services/mailer.js';
import { cancelInvitation, changeRole, createLink, inviteStaff, renewInvitation, switchStaff } from '../services/staff.js';
import { HttpError } from '../utils/httpError.js';
import { parseInvitation, parsePage, parseStaffRole, parseSwitch } from '../validators/staff.js';
import { readId } from './ownCourse.js';

// The staff accounts and the activity log, for a Super admin.

const PAGE_SIZE = 30;

const staffView = ({ id, fullName, email, role, status, lastLoginAt, link }) => ({
  ...{ id, fullName, email, role, status, lastLoginAt },
  // Until when an invitation can be accepted, or null.
  invitedUntil: status === 'invited' ? (link?.expiresAt ?? null) : null,
});
const staffId = (req) => readId(req.params.id, new HttpError(404, 'Staff account not found'));

export async function listStaff(req, res) {
  const staff = await Staff.find().sort({ createdAt: 1, _id: 1 });
  res.json({ staff: staff.map(staffView) });
}

// The invitation stays when the email fails, because it can be sent again.
async function sendInvitation(res, status, staff, address) {
  let emailed = true;
  try {
    await mailer.sendStaffLink(staff.email, { address, role: staff.role });
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    emailed = false;
  }
  res.status(status).json({ staff: staffView(staff), emailed });
}

export async function addStaff(req, res) {
  const details = parseInvitation(req.body);
  mailer.assertReady();
  const { address, link } = createLink();
  await sendInvitation(res, 201, await inviteStaff(req.staff, details, link), address);
}

export async function sendStaffAgain(req, res) {
  const id = staffId(req);
  mailer.assertReady();
  const { address, link } = createLink();
  await sendInvitation(res, 200, await renewInvitation(req.staff, id, link), address);
}

export async function removeInvitation(req, res) {
  await cancelInvitation(req.staff, staffId(req));
  res.json({ done: true });
}

export async function changeStaffRole(req, res) {
  await changeRole(req.staff, staffId(req), parseStaffRole(req.body));
  res.json({ done: true });
}

export async function changeStaffStatus(req, res) {
  await switchStaff(req.staff, staffId(req), parseSwitch(req.body));
  res.json({ done: true });
}

// The newest first.
export async function listActivity(req, res) {
  const page = parsePage(req.query);
  const [entries, total] = await Promise.all([
    Activity.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Activity.estimatedDocumentCount(),
  ]);
  res.json({
    entries: entries.map(({ id, staffName, action, target, details, createdAt }) => ({
      ...{ id, staffName, action, target, details, createdAt },
    })),
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  });
}
