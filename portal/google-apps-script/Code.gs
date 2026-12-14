/**
 * InGage EduTech – Google Sheet + Drive collector for the website forms.
 *
 *  Fee payment form (#register)              → tab "Fee payments"         (+ receipt screenshot saved in Google Drive)
 *  College registration (#college-registration) → tab "College registrations"
 *  Career Readiness Challenge (#career-readiness) → tab "Career readiness"
 *
 * Setup (once):
 *  1. Create a Google Sheet (e.g. "InGage – Payments & Registrations"). Extensions → Apps Script. Paste this file.
 *  2. Optional: create a Drive folder for receipts and put its id in FOLDER_ID (the part after /folders/ in its link).
 *     Left empty, a folder "InGage fee receipts" is created in your Drive on the first upload.
 *  3. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone. Copy the web app URL (…/exec).
 *  4. In public/index.html set CFG.sheet.url to that URL and CFG.sheet.view to the Google Sheet link, then rebuild.
 *  After changing this script, deploy again (Manage deployments → edit → New version) so the URL keeps working.
 */
var FOLDER_ID = '';
var MAX_FILE = 5 * 1024 * 1024;

var TABS = {
  payment: {
    name: 'Fee payments',
    cols: [['Submitted at', '_at'], ['Student Name', 'name'], ['Student Phone Number', 'phone'], ['College Name', 'college'], ['Course Name', 'course'],
      ['Paid Amount', 'amount'], ['Payee Name (Paid Account Holder Name)', 'payee'], ['Fee Paid Date', 'paid'], ['Transaction ID', 'txn'], ['UTR NO', 'utr'],
      ['E-Mail ID', 'email'], ['Receipt Proof (Screenshot)', '_file'], ['Status', '_status']]
  },
  college: {
    name: 'College registrations',
    cols: [['Submitted at', '_at'], ['Name of Institution / College', 'college'], ['Institution Location (City & District)', 'location'], ['Management Representative', 'rep'],
      ['Designation', 'designation'], ['Official Email ID', 'email'], ['Mobile Number', 'phone'], ['Department(s) Participating', 'departments'],
      ['Target Student Year', 'year'], ['Approximate Number of Students', 'students']]
  },
  readiness: {
    name: 'Career readiness',
    cols: [['Submitted at', '_at'], ['Name', 'name'], ['Mail ID', 'email'], ['Mobile no', 'phone'], ['Score (out of 125)', 'score'], ['Degree alone enough?', 'degreeAloneEnough'],
      ['Industry', 'ratingIndustry'], ['Technical', 'ratingTechnical'], ['AI', 'ratingAi'], ['Digital', 'ratingDigital'], ['Communication', 'ratingCommunication'],
      ['Problem solving', 'ratingProblemSolving'], ['Workplace', 'ratingWorkplace'], ['Certification', 'ratingCertification'], ['Strongest area (1-5)', 'ratingStrongestArea'],
      ['Biggest gap', 'biggestGap'], ['Role in 3 years', 'futureRole'], ['Domain', 'domain'], ['Strongest asset', 'strongestAsset'], ['Most urgent asset', 'urgentAsset'],
      ['Candidate pick', 'candidateChoice'], ['Skill in 30 days', 'skillIn30Days'], ['Project in 60 days', 'projectIn60Days'], ['Credential in 90 days', 'credentialIn90Days'],
      ['First action in 7 days', 'firstActionIn7Days'], ['Support', 'supportSources']]
  }
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var tab = TABS[body.kind];
    if (!tab) return out({ ok: false, error: 'Unknown form.' });
    var data = body.data || {};
    var fileUrl = '';
    if (body.file && body.file.data) fileUrl = saveFile(body.kind, data, body.file);
    if (body.kind == 'payment' && !fileUrl) return out({ ok: false, error: 'Please attach the payment receipt.' });
    lock.waitLock(20000);
    var sh = sheet(tab);
    sh.appendRow(tab.cols.map(function (c) {
      if (c[1] == '_at') return new Date();
      if (c[1] == '_file') return fileUrl;
      if (c[1] == '_status') return 'Pending';
      return clean(data[c[1]]);
    }));
    return out({ ok: true, fileUrl: fileUrl });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err).slice(0, 200) });
  } finally {
    try { lock.releaseLock(); } catch (x) { /* not held */ }
  }
}

function doGet() { return out({ ok: true, service: 'InGage forms' }); }

function sheet(tab) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(tab.name);
  if (!sh) {
    sh = ss.insertSheet(tab.name);
    sh.appendRow(tab.cols.map(function (c) { return c[0]; }));
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, tab.cols.length).setFontWeight('bold').setBackground('#0f2340').setFontColor('#ffffff');
  }
  return sh;
}

function saveFile(kind, data, f) {
  var type = String(f.type || '');
  if (!/^(image\/(png|jpe?g|webp|gif|heic|heif)|application\/pdf)$/.test(type)) throw new Error('Upload a picture (screenshot) or a PDF.');
  var bytes = Utilities.base64Decode(String(f.data));
  if (bytes.length > MAX_FILE) throw new Error('The receipt must be 5 MB or smaller.');
  var ext = (String(f.name || '').match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
  var name = [kind, data.name || '', data.txn || data.utr || '', Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HHmm')].join(' ').replace(/[\\/:*?"<>|]+/g, '').trim() + ext;
  var file = folder().createFile(Utilities.newBlob(bytes, type, name));
  return file.getUrl();
}

function folder() {
  if (FOLDER_ID) return DriveApp.getFolderById(FOLDER_ID);
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* deleted: make a new one */ } }
  var f = DriveApp.createFolder('InGage fee receipts');
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}

// stop spreadsheet formulas from being injected through the form
function clean(v) {
  if (v == null) return '';
  if (typeof v == 'number' || typeof v == 'boolean') return v;
  var s = String(v).slice(0, 2000);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
