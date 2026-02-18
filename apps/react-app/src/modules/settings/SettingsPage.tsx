import { useState, useEffect, useRef } from "react";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { SettingsSidebar } from "./components/SettingsSidebar";
import CompanyProfile from "./components/companyProfile";
import type { CompanyFormData, FormErrors, BusinessHours, TeamMember, TeamMemberDetail, PermissionLevel } from "./types";
import TeamManagementList from "./components/manageTeam/TeamManagementList";
import { AddMemberForm } from "./components/manageTeam/AddMemberForm";
import { useAppSelector } from "@/store/hooks";
import { HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { SyncfusionSelect } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";

export default function SettingsPage() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const enums = useAppSelector((state) => state.enumsData.enums);
  const [activeTab, setActiveTab] = useState("company-settings");
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const lastSavedDataRef = useRef<any>(null);
  const companyProfileSaveRef = useRef<(() => Promise<void>) | null>(null);
  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  const [formData, setFormData] = useState<CompanyFormData>({
    company_name: "",
    phone_country_code: "+1",
    phone_national_number: "",
    email: "",
    address_title: "",
    street_1: "",
    city: "",
    province: "",
    short_address: "",
    country: "eg",
    timezone: "Africa/Cairo",
    date_format: "MMM D, YYYY",
    time_format: "12",
    first_day_of_week: "0",
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>({
    sunday: { is_open: 1, start: "09:00", end: "22:00" },
    monday: { is_open: 1, start: "09:00", end: "22:00" },
    tuesday: { is_open: 1, start: "09:00", end: "22:00" },
    wednesday: { is_open: 1, start: "09:00", end: "22:00" },
    thursday: { is_open: 1, start: "09:00", end: "22:00" },
    friday: { is_open: 0, start: null, end: null },
    saturday: { is_open: 0, start: null, end: null },
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Initialize last saved data
  useEffect(() => {
    lastSavedDataRef.current = JSON.stringify({ formData, businessHours });
  }, []);

  // Detect country code from browser
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone.includes("Riyadh") || timezone.includes("Riyadh")) {
      setFormData((prev) => ({ ...prev, phoneCode: "+966" }));
    }
  }, []);

  const handleSave = async () => {
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      lastSavedDataRef.current = JSON.stringify({ formData });
    } catch (error: any) {
      if (error.message?.includes("email")) {
        setErrors((prev) => ({
          ...prev,
          email: intl.formatMessage({ id: "validation.emailUnique" }),
        }));
      }
    }
  };

  const handleSaveClick = async () => {
    setLoading(true);
    try {
      if (companyProfileSaveRef.current) {
        await companyProfileSaveRef.current();
        return;
      }
      await handleSave();
    } finally {
      setLoading(false);
    }
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case "company-settings":
        return (
          <CompanyProfile
            onRegisterSave={(saveFn) => {
              companyProfileSaveRef.current = saveFn;
            }}
          />
        );
      case "business-profile":
      case "products-services":
      case "custom-fields":
      case "automations":
      case "manage-team":
        return (
          <TeamManagementList
            onAddNew={() => setIsAddingMember(true)}
            onEditMember={(member: TeamMember) => {
              const roleEnums = (enums?.user_role_enums ?? [])
                .filter((o: { label: string; value: string }) => o.label !== "Account Owner");
              const validRoleValues = roleEnums.map((o: { value: string }) => o.value);
              const mappedRole = validRoleValues.includes(member.role)
                ? (member.role as PermissionLevel)
                : (roleEnums[0]?.value ?? "") as PermissionLevel;

              const detail: TeamMemberDetail = {
                ...member,
                isOwner: member.role === "Account owner",
                full_name: member.full_name,
                phone_code: member.phone_country_code ?? "+1",
                phone_number: member.phone_national_number ?? "",
                street_1: member.street_1 ?? "",
                city: member.city ?? "",
                province: member.province ?? "",
                short_address: member.short_address ?? "",
                schedule: null,
                permission_level: mappedRole,
                reassign_invoice_reminders: false,
                surveys_opt_in: false,
                invitation_language: member.invitation_language ?? "en",
                photo_url: member.image_url ?? null,
              };
              setEditingMember(detail);
            }}
          />
        );
      case "work-settings":
      case "schedule":
      case "location-services":
      case "route-optimization":
      case "job-forms":
      case "client-hub":
      case "emails-text-messages":
      case "requests":
      case "bookings":
      case "payment-integrations":
        return (
          <div className="w-full">
            <h2
              className={`text-2xl font-bold text-gray-900 mb-4 ${isRTL ? "text-right" : "text-left"}`}
            >
              {intl.formatMessage({
                id: `settings.sidebar.${activeTab.replace(/-/g, "")}` as any,
              }) || activeTab}
            </h2>
            <p className="text-gray-600">
              {intl.formatMessage({ id: "settings.title" })} - {activeTab}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  // When adding or editing a member, render the form full-width (no sidebar)
  if (isAddingMember) {
    return <AddMemberForm mode="add" onBack={() => setIsAddingMember(false)} />;
  }

  if (editingMember) {
    return (
      <AddMemberForm
        mode="edit"
        memberData={editingMember}
        onBack={() => setEditingMember(null)}
      />
    );
  }

  return (
    <div className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}>
      <div className="w-full flex flex-col align-center justify-center">
        {/* Left Sidebar Navigation */}
        <div className="w-full flex items-center justify-center py-[15px]">
          <div className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[950px]"}`}>
            <div
              className="flex gap-2 items-center cursor-pointer"
              onClick={() => navigate("/home")}
            >
              <HiMiniArrowRight className="w-4 h-4" />
              <p className="text-lg font-medium text-[#111827]">
                {intl.formatMessage({ id: "settings.title" })}
              </p>
            </div>
            <ButtonComponent
              type="button"
              disabled={loading}
              onClick={handleSaveClick}
              style={{
                backgroundColor: "#060606",
                color: "white",
                fontSize: "14px",
                width: "78px",
                height: "34px",
                borderRadius: "8px",
                fontWeight: "500",
                textTransform: "capitalize",
                boxShadow: "0px 0px 0px 2px #FFFFFF",
              }}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Saving...
                </span>
              ) : (
                intl.formatMessage({ id: "edit" })
              )}
            </ButtonComponent>
          </div>
        </div>
        {/* Main Content Area */}
        <main className="flex-1">
          <div
            className={`flex justify-center gap-4 ${isMobile ? "flex-col items-center" : "flex-row"}`}
          >
            {!isMobile ? (
              <SettingsSidebar
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            ) : (
              <SyncfusionSelect
                change={(e: any) => setActiveTab(e.value)}
                dataSource={[
                  { value: "company-settings", text: intl.formatMessage({ id: "settings.sidebar.companySettings" }) },
                  { value: "business-profile", text: intl.formatMessage({ id: "settings.sidebar.businessProfile" }) },
                  { value: "products-services", text: intl.formatMessage({ id: "settings.sidebar.productsServices" }) },
                  { value: "custom-fields", text: intl.formatMessage({ id: "settings.sidebar.customFields" }) },
                  { value: "automations", text: intl.formatMessage({ id: "settings.sidebar.automations" }) },
                  { value: "manage-team", text: intl.formatMessage({ id: "settings.sidebar.manageTeam" }) },
                  { value: "work-settings", text: intl.formatMessage({ id: "settings.sidebar.workSettings" }) },
                  { value: "schedule", text: intl.formatMessage({ id: "settings.sidebar.schedule" }) },
                  { value: "location-services", text: intl.formatMessage({ id: "settings.sidebar.locationServices" }) },
                  { value: "route-optimization", text: intl.formatMessage({ id: "settings.sidebar.routeOptimization" }) },
                  { value: "job-forms", text: intl.formatMessage({ id: "settings.sidebar.jobForms" }) },
                  { value: "client-hub", text: intl.formatMessage({ id: "settings.sidebar.clientHub" }) },
                  { value: "payment-integrations", text: intl.formatMessage({ id: "settings.sidebar.paymentIntegrations" }) },
                ]}
                className="w-full max-w-[70%] bg-white"
                fields={{ text: "text", value: "value" }}
              />
            )}
            <div className={`${isMobile ? "w-full" : ""}`}>{renderActiveTab()}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
