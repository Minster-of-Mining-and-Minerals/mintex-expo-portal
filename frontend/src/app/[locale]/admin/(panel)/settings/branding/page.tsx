"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetPublicBrandingQuery,
  useUpdateBrandingMutation,
} from "@/redux/api/brandingApi";
import { FileUploadComponent } from "@/components/common/FileUploadField";
import { getFileUrl } from "@/utils/fileUrl";
import { Link } from "@/i18n/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePermissions } from "@/hooks/usePermissions";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { HERO_TAGLINE_EN, ORG_NAME_EN } from "@/lib/organizationBranding";

export default function BrandingSettingsPage() {
  const { can, isLoading: permLoading } = usePermissions();
  const { data, isLoading } = useGetPublicBrandingQuery();
  const [updateBranding, { isLoading: saving }] = useUpdateBrandingMutation();
  const b = data?.data;

  const [primaryHex, setPrimaryHex] = useState("#d4af37");
  const [accentHex, setAccentHex] = useState("#000000");
  const [logoIds, setLogoIds] = useState<string[]>([]);
  const [heroImageIds, setHeroImageIds] = useState<string[]>([]);
  const [systemNameEn, setSystemNameEn] = useState("");
  const [systemNameAm, setSystemNameAm] = useState("");
  const [heroTaglineEn, setHeroTaglineEn] = useState("");
  const [heroTaglineAm, setHeroTaglineAm] = useState("");
  const [heroBadgeEn, setHeroBadgeEn] = useState("");
  const [heroBadgeAm, setHeroBadgeAm] = useState("");
  const [heroDescriptionEn, setHeroDescriptionEn] = useState("");
  const [heroDescriptionAm, setHeroDescriptionAm] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactAddressEn, setContactAddressEn] = useState("");
  const [contactAddressAm, setContactAddressAm] = useState("");

  useEffect(() => {
    if (!b) return;
    setPrimaryHex(b.primary_hex);
    setAccentHex(b.accent_hex);
    setLogoIds(b.logo_attachment_id ? [b.logo_attachment_id] : []);
    setHeroImageIds(b.hero_image_attachment_id ? [b.hero_image_attachment_id] : []);
    setSystemNameEn(b.system_name_en ?? "");
    setSystemNameAm(b.system_name_am ?? "");
    setHeroTaglineEn(b.hero_tagline_en ?? "");
    setHeroTaglineAm(b.hero_tagline_am ?? "");
    setHeroBadgeEn(b.hero_badge_en ?? "");
    setHeroBadgeAm(b.hero_badge_am ?? "");
    setHeroDescriptionEn(b.hero_description_en ?? "");
    setHeroDescriptionAm(b.hero_description_am ?? "");
    setContactEmail(b.contact_email ?? "");
    setContactPhone(b.contact_phone ?? "");
    setContactAddressEn(b.contact_address_en ?? "");
    setContactAddressAm(b.contact_address_am ?? "");
  }, [b]);

  if (permLoading || isLoading) {
    return <Loading01 />;
  }

  const canView =
    can("SYSTEM_BRANDING:READ") || can("SYSTEM_BRANDING:UPDATE");
  const canSave = can("SYSTEM_BRANDING:UPDATE");

  if (!canView) {
    return (
      <div className="flex min-h-[40vh] w-full min-w-0 items-center justify-center px-4 py-8">
        <p className="max-w-md text-center text-destructive">
          You do not have permission to view system branding.
        </p>
      </div>
    );
  }

  const onSave = async () => {
    if (!canSave) return;
    try {
      await updateBranding({
        primary_hex: primaryHex,
        accent_hex: accentHex,
        logo_attachment_id: logoIds[0] ?? null,
        hero_image_attachment_id: heroImageIds[0] ?? null,
        system_name_en: systemNameEn || null,
        system_name_am: systemNameAm || null,
        hero_tagline_en: heroTaglineEn || null,
        hero_tagline_am: heroTaglineAm || null,
        hero_badge_en: heroBadgeEn || null,
        hero_badge_am: heroBadgeAm || null,
        hero_description_en: heroDescriptionEn || null,
        hero_description_am: heroDescriptionAm || null,
        contact_email: contactEmail.trim() || null,
        contact_phone: contactPhone.trim() || null,
        contact_address_en: contactAddressEn.trim() || null,
        contact_address_am: contactAddressAm.trim() || null,
      }).unwrap();
      toast.success("Branding saved");
    } catch (err) {
      const message = (err as { data?: { message?: string } })?.data?.message;
      toast.error(message || "Failed to save branding");
    }
  };

  const disabledFields = !canSave;

  return (
    <div className="w-full min-w-0 space-y-4 pb-8">
      <Card className="gap-4 py-4 shadow-sm sm:gap-6 sm:py-6">
        <CardHeader className="gap-2 px-4 sm:px-6">
          <CardTitle className="text-xl sm:text-2xl">Branding</CardTitle>
          <CardDescription className="text-pretty max-w-prose">
            Colors and logo apply across the app. Landing page text is used when
            no hero slide is switched on; leave a field empty to use the default text.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3 xl:items-start">
        <div className="space-y-4 sm:space-y-6 xl:col-span-2 min-w-0">
          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">Theme</CardTitle>
              <CardDescription>
                Primary and accent colors drive buttons, links, and highlights.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 py-4 sm:px-6 sm:py-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 min-w-0">
                  <Label htmlFor="primary">Primary color</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      id="primary"
                      type="color"
                      value={primaryHex}
                      onChange={(e) => setPrimaryHex(e.target.value)}
                      disabled={disabledFields}
                      className="h-12 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-background disabled:opacity-50 sm:h-10 sm:w-24"
                      aria-label="Pick primary color"
                    />
                  </div>
                </div>
                <div className="space-y-2 min-w-0">
                  <Label htmlFor="accent">Accent color</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      id="accent"
                      type="color"
                      value={accentHex}
                      onChange={(e) => setAccentHex(e.target.value)}
                      disabled={disabledFields}
                      className="h-12 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-background disabled:opacity-50 sm:h-10 sm:w-24"
                      aria-label="Pick accent color"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">
                System name (navbar & landing)
              </CardTitle>
              <CardDescription className="text-pretty">
                Shown in the navbar and as the landing page headline.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-2 lg:gap-6">
              <div className="space-y-2 min-w-0">
                <Label htmlFor="system-name-en">System name</Label>
                <Input
                  id="system-name-en"
                  value={systemNameEn}
                  onChange={(e) => setSystemNameEn(e.target.value)}
                  disabled={disabledFields}
                  placeholder={ORG_NAME_EN}
                  className="w-full min-w-0"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <CardTitle className="text-base sm:text-lg">
                    Home page hero
                  </CardTitle>
                  <CardDescription className="text-pretty">
                    The hero is a slideshow of images and videos, each with its own
                    text and buttons. The image below is the fallback, shown only
                    when no slides are active.
                  </CardDescription>
                </div>
                <Button asChild>
                  <Link href="/admin/settings/branding/hero">Manage hero slides</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-2 lg:gap-6">
              <div className="min-w-0 space-y-2">
                <FileUploadComponent
                  id="hero-background-image"
                  label="Fallback image"
                  value={heroImageIds}
                  onChange={setHeroImageIds}
                  multiple={false}
                  accept="image/png,image/jpeg,image/webp"
                  fieldClass="min-h-[10rem] py-6"
                />
                <p className="text-[13px] text-slate-500">
                  JPG, PNG or WebP. Best size: 1920 × 1080 px or larger, landscape.
                  Keep the main subject on the right so the text stays readable.
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <span className="text-sm font-medium text-slate-900">Current image</span>
                {heroImageIds.length > 0 && heroImageIds[0] !== b?.hero_image_attachment_id ? (
                  <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-border bg-slate-50 px-4 text-center text-sm text-slate-600">
                    New image selected. Save changes to show it on the home page.
                  </div>
                ) : (
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-slate-100">
                    <img
                      src={
                        b?.hero_image_file_path && heroImageIds.length > 0
                          ? getFileUrl(b.hero_image_file_path)
                          : "/mintex/hands.jpg"
                      }
                      alt="Current home page background"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {b?.hero_image_file_path && heroImageIds.length > 0
                        ? "Live on home page"
                        : "Default photo · live on home page"}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">
                Landing page
              </CardTitle>
              <CardDescription>
                Badge, headline line, and body copy for the public home page.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 py-4 sm:px-6 sm:py-6">
              <div className="grid max-w-3xl gap-4 min-w-0 sm:gap-6">
                <div className="space-y-4 min-w-0">
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="badge-en">Badge</Label>
                    <Input
                      id="badge-en"
                      value={heroBadgeEn}
                      onChange={(e) => setHeroBadgeEn(e.target.value)}
                      disabled={disabledFields}
                      className="w-full min-w-0"
                    />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="tagline-en">Headline second line</Label>
                    <Input
                      id="tagline-en"
                      value={heroTaglineEn}
                      onChange={(e) => setHeroTaglineEn(e.target.value)}
                      disabled={disabledFields}
                      placeholder={HERO_TAGLINE_EN}
                      className="w-full min-w-0"
                    />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="desc-en">Description</Label>
                    <Textarea
                      id="desc-en"
                      value={heroDescriptionEn}
                      onChange={(e) => setHeroDescriptionEn(e.target.value)}
                      disabled={disabledFields}
                      rows={5}
                      className="min-h-[120px] w-full min-w-0 resize-y sm:min-h-[140px]"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">Public contact details</CardTitle>
              <CardDescription className="text-pretty">
                Shown on the Help &amp; Contact page and in the site footer. Leave a
                field empty to hide it. New contact form messages are also emailed
                to this address.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-2 lg:gap-6">
              <div className="space-y-2 min-w-0">
                <Label htmlFor="contact-email">Email address</Label>
                <Input
                  id="contact-email"
                  type="email"
                  autoComplete="off"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  disabled={disabledFields}
                  placeholder="info@example.gov.et"
                  className="w-full min-w-0"
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label htmlFor="contact-phone">Phone number</Label>
                <Input
                  id="contact-phone"
                  type="tel"
                  autoComplete="off"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  disabled={disabledFields}
                  placeholder="+251 …"
                  className="w-full min-w-0"
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label htmlFor="contact-address-en">Office address (English)</Label>
                <Textarea
                  id="contact-address-en"
                  value={contactAddressEn}
                  onChange={(e) => setContactAddressEn(e.target.value)}
                  disabled={disabledFields}
                  rows={3}
                  className="w-full min-w-0 resize-y"
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label htmlFor="contact-address-am">Office address (Amharic)</Label>
                <Textarea
                  id="contact-address-am"
                  lang="am"
                  value={contactAddressAm}
                  onChange={(e) => setContactAddressAm(e.target.value)}
                  disabled={disabledFields}
                  rows={3}
                  className="w-full min-w-0 resize-y"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 sm:space-y-6 min-w-0 xl:sticky xl:top-6">
          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="border-b border-border bg-muted/30 px-4 py-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">Logo</CardTitle>
              <CardDescription>
                PNG, JPEG, WebP, or SVG. Shown in the header, sidebar, and auth
                screens when no custom URL is set.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 py-4 sm:px-6 sm:py-6">
              <FileUploadComponent
                id="org-logo"
                label="Organization logo"
                value={logoIds}
                onChange={canSave ? setLogoIds : () => {}}
                multiple={false}
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                fieldClass="min-h-[8rem] sm:min-h-[10rem] py-4 sm:py-6"
              />
            </CardContent>
            <CardFooter className="flex flex-col gap-4 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
              <Button
                type="button"
                onClick={onSave}
                disabled={saving || !canSave}
                className="w-full sm:w-auto sm:min-w-[10rem]"
                size="lg"
              >
                {saving ? "Saving…" : "Save branding"}
              </Button>
              {!canSave && (
                <p className="text-center text-sm text-muted-foreground text-pretty sm:text-left">
                  Read-only. Users with{" "}
                  <span className="font-medium">system_branding:update</span>{" "}
                  can edit.
                </p>
              )}
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
