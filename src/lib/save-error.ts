export function missingSaveFunction(message: string) {
  return /k_save_box_checked/i.test(message) && /schema cache|could not find|does not exist/i.test(message);
}
export const UPDATE_STORAGE = "Хранилище этой копии приложения не обновлено: отсутствует защищённое сохранение сундука. Нужно применить обновление 0013_box_revision_guard.sql; фото и список пока остаются в черновике.";
/** Any token-checked function the app calls but this installation's database does not have yet. */
export function missingFunction(message: string) {
  return /could not find the function|schema cache/i.test(message) || /function .* does not exist/i.test(message);
}
export const UPDATE_DATABASE = "Хранилище этой копии приложения не обновлено, поэтому раздел пока не работает. Нужно один раз выполнить файл supabase-update.sql в своей базе — данные при этом не меняются.";
