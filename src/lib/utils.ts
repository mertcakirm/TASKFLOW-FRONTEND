export type Params = Record<string, string | number | boolean | null | undefined>;

// Boş değerler sorguya girmez: sunucu ?search= gibi boş filtreleri reddeder
export const withQuery = (path: string, params: Params) => {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '');
  return entries.length ? `${path}?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))}` : path;
};

// '/tasks/a/comments?page=1' → ['tasks', 'a', 'comments', 'page=1']; ['tasks'] hepsini birden geçersiz kılar
export const keyOf = (path: string) => path.split(/[/?]/).filter(Boolean);

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const fields = <T extends object>(value: T) => Object.keys(value) as (keyof T)[];

export const changed = <T extends object>(base: T, form: T): Partial<T> =>
  Object.fromEntries(fields(form).filter((key) => !same(base[key], form[key])).map((key) => [key, form[key]])) as Partial<T>;

// Sürüm çakışmasında: dokunulmamış alanlar güncel değeri alır, kullanıcının yazdıkları kalır.
// conflicts: hem kullanıcının hem başkasının farklı değiştirdiği alanlar
export const rebase = <T extends object>(base: T, fresh: T, form: T) => {
  const touched = changed(base, form);
  return {
    form: { ...fresh, ...touched },
    conflicts: fields(form).filter(
      (key) => key in touched && !same(base[key], fresh[key]) && !same(form[key], fresh[key]),
    ),
  };
};

export const parseTags = (text: string) => [...new Set(text.split(',').map((tag) => tag.trim()).filter(Boolean))];

// bcrypt sınırı: Türkçe harfler 2 bayttır
export const passwordTooLong = (password: string) => new TextEncoder().encode(password).length > 72;
