import type { TFunction } from "i18next";

const BACKEND_ERROR_AR: Record<string, string> = {
  "Please log in first": "يرجى تسجيل الدخول أولاً",
  "Invalid or expired token": "الجلسة غير صالحة أو منتهية",
  "Session expired. Please log in again": "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى",
  "Account no longer exists": "الحساب لم يعد موجوداً",
  "Your account is blocked": "تم حظر حسابك",
  "You do not have permission": "ليست لديك صلاحية الوصول",
  "Incorrect email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "Admin access required": "يتطلب صلاحيات مسؤول",
  "You cannot block your own admin account": "لا يمكنك حظر حسابك الإداري",
  "Admin accounts cannot be blocked": "لا يمكن حظر حسابات المسؤولين",
  "User not found": "المستخدم غير موجود",
  "Listing not found": "الإعلان غير موجود",
  "Cannot moderate a deleted listing": "لا يمكن مراجعة إعلان محذوف",
  "Report not found": "البلاغ غير موجود",
  "Target listing not found": "الإعلان المُبلَّغ عنه غير موجود",
  "Target user not found": "المستخدم المُبلَّغ عنه غير موجود",
  "You cannot report your own listing": "لا يمكنك الإبلاغ عن إعلانك الخاص",
  "You cannot report your own account": "لا يمكنك الإبلاغ عن حسابك الشخصي",
  "You already have a pending report for this target": "لديك بالفعل بلاغ قيد المراجعة لهذه الجهة",
  "A category with this name already exists": "يوجد تصنيف بهذا الاسم بالفعل",
  "Another category with this name already exists": "يوجد تصنيف آخر بهذا الاسم بالفعل",
  "Category not found": "التصنيف غير موجود",
  "Rejection reason is required": "سبب الرفض مطلوب",
  "Listing price exceeds the request budget":
    "سعر الإعلان أعلى من ميزانية الطلب — اختر إعلاناً أرخص أو اطلب من صاحب الطلب تعديل الميزانية.",
  "You already offered this listing": "قدّمت هذا العرض مسبقاً من نفس الإعلان.",
  "Listing not found or not eligible":
    "الإعلان غير موجود أو غير مؤهل (تأكد أنه معتمد ونشط ويخصك).",
  "Listing category does not match the request": "تصنيف الإعلان لا يطابق تصنيف الطلب.",
  "Request is not open for offers": "الطلب مغلق ولا يقبل عروضاً جديدة.",
  "You cannot offer on your own request": "لا يمكنك تقديم عرض على طلبك أنت.",
  "Invalid ID": "معرّف غير صالح — حدّث الصفحة وحاول مرة أخرى.",
};

export function extractApiError(
  err: unknown,
  fallback: string,
  language: "en" | "ar" = "en"
): string {
  const axiosErr = err as {
    response?: { data?: { error?: string; message?: string } };
    message?: string;
  };
  const raw =
    axiosErr?.response?.data?.error ||
    axiosErr?.response?.data?.message ||
    "";

  if (!raw) return fallback;
  if (language === "ar") {
    if (BACKEND_ERROR_AR[raw]) return BACKEND_ERROR_AR[raw];
    const linkedMatch = raw.match(
      /^Cannot delete category with (\d+) linked listing\(s\)/
    );
    if (linkedMatch) {
      return `لا يمكن حذف تصنيف مرتبط بـ ${linkedMatch[1]} إعلان. يرجى تعطيله بدلاً من الحذف.`;
    }
  }
  return raw;
}

export function translateCondition(condition: string, t: TFunction): string {
  const normalized = condition.toLowerCase().replace(/\s+/g, "_");
  const key = `common.conditions.${normalized}`;
  const translated = t(key);
  return translated === key
    ? condition.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : translated;
}

export {
  apiBaseUrl,
  resolveMediaUrl,
  getListingCover,
  getListingGalleryUrls,
  getPlaceholderCoverUrl,
  isUnusableMediaPath,
} from "./mediaUrl";

export function translateListingType(type: string, t: TFunction): string {
  if (type === "sell") return t("common.types.sell");
  if (type === "exchange") return t("common.types.exchange");
  if (type === "both") return t("common.types.both");
  return type;
}
