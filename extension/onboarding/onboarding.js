import { ensureTargetFolder } from '../lib/drive-api.js';
import { applyTranslations, createTranslator } from '../lib/i18n.js';
import { hydrateMdiIcons } from '../lib/mdi-icons.js';
import { applyTheme, getSettings, INTRO_URL, updateSettings } from '../lib/storage.js';

let t = (k) => k;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function getSelectedQuality() {
  const checked = document.querySelector('input[name="quality"]:checked');
  return checked ? checked.value : 'smart';
}

async function init() {
  hydrateMdiIcons();
  const settings = await getSettings();
  applyTheme(settings.theme);
  const translator = createTranslator(settings.locale);
  t = translator.t;
  applyTranslations(t);

  document.getElementById('btnTour').href = INTRO_URL;
  document.getElementById('chkAutoSave').checked = Boolean(settings.autoSaveEnabled);

  document.getElementById('btnConnect').addEventListener('click', async () => {
    const autoSaveEnabled = document.getElementById('chkAutoSave').checked;
    const imageQuality = getSelectedQuality();
    try {
      await ensureTargetFolder(true);
      await updateSettings({
        driveEnabled: true,
        autoSaveEnabled,
        imageQuality,
        onboardingDone: true
      });
      document.getElementById('doneBanner').classList.add('show');
    } catch (err) {
      if (err?.message === 'MISSING_OAUTH_CLIENT_ID') {
        showToast(t('driveAuthMissingClient'));
      } else {
        showToast(err?.message || t('hostSaveError'));
      }
    }
  });

  document.getElementById('btnSkip').addEventListener('click', async () => {
    const imageQuality = getSelectedQuality();
    await updateSettings({
      driveEnabled: false,
      autoSaveEnabled: false,
      imageQuality,
      onboardingDone: true
    });
    document.getElementById('doneBanner').classList.add('show');
  });
}

init();
