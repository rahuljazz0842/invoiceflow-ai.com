import {
  AddressBook as AddressBookGlyph,
  ArrowDownLeft as ArrowDownLeftGlyph,
  ArrowLeft as ArrowLeftGlyph,
  ArrowRight as ArrowRightGlyph,
  ArrowUpRight as ArrowUpRightGlyph,
  Bell as BellGlyph,
  BellRinging as BellRingingGlyph,
  BookOpen as BookOpenGlyph,
  CalendarDots as CalendarDotsGlyph,
  CaretDown as CaretDownGlyph,
  CaretRight as CaretRightGlyph,
  ChartBar as ChartBarGlyph,
  Check as CheckGlyph,
  CheckCircle as CheckCircleGlyph,
  CheckSquare as CheckSquareGlyph,
  Checks as ChecksGlyph,
  Clock as ClockGlyph,
  ClockCounterClockwise as ClockCounterClockwiseGlyph,
  Copy as CopyGlyph,
  CreditCard as CreditCardGlyph,
  Crown as CrownGlyph,
  DownloadSimple as DownloadSimpleGlyph,
  EnvelopeSimple as EnvelopeSimpleGlyph,
  EnvelopeSimpleOpen as EnvelopeSimpleOpenGlyph,
  Eye as EyeGlyph,
  EyeSlash as EyeSlashGlyph,
  FileText as FileTextGlyph,
  Files as FilesGlyph,
  Gear as GearGlyph,
  House as HouseGlyph,
  Lifebuoy as LifebuoyGlyph,
  MagnifyingGlass as MagnifyingGlassGlyph,
  Monitor as MonitorGlyph,
  Moon as MoonGlyph,
  PaperPlaneTilt as PaperPlaneTiltGlyph,
  PencilSimple as PencilSimpleGlyph,
  Plus as PlusGlyph,
  Receipt as ReceiptGlyph,
  Scan as ScanGlyph,
  ShareNetwork as ShareNetworkGlyph,
  ShieldCheck as ShieldCheckGlyph,
  SignOut as SignOutGlyph,
  Sliders as SlidersGlyph,
  Sparkle as SparkleGlyph,
  Square as SquareGlyph,
  SquaresFour as SquaresFourGlyph,
  Sun as SunGlyph,
  Trash as TrashGlyph,
  UserPlus as UserPlusGlyph,
  Users as UsersGlyph,
  Wallet as WalletGlyph,
  WarningCircle as WarningCircleGlyph,
  X as XGlyph,
  type IconProps,
} from "phosphor-react-native";

type AppIconProps = Omit<IconProps, "weight">;
export type AppIcon = React.FC<AppIconProps>;

function filledIcon(name: string, Glyph: React.ComponentType<IconProps>): AppIcon {
  const Icon: AppIcon = (props) => <Glyph {...props} weight="fill" />;
  Icon.displayName = name;
  return Icon;
}

export const AlertCircle = filledIcon("AlertCircle", WarningCircleGlyph);
export const ArrowDownLeft = filledIcon("ArrowDownLeft", ArrowDownLeftGlyph);
export const ArrowLeft = filledIcon("ArrowLeft", ArrowLeftGlyph);
export const ArrowRight = filledIcon("ArrowRight", ArrowRightGlyph);
export const ArrowUpRight = filledIcon("ArrowUpRight", ArrowUpRightGlyph);
export const Bell = filledIcon("Bell", BellGlyph);
export const BellRing = filledIcon("BellRing", BellRingingGlyph);
export const BookOpen = filledIcon("BookOpen", BookOpenGlyph);
export const CalendarDays = filledIcon("CalendarDays", CalendarDotsGlyph);
export const ChartNoAxesCombined = filledIcon("ChartNoAxesCombined", ChartBarGlyph);
export const Check = filledIcon("Check", CheckGlyph);
export const CheckCheck = filledIcon("CheckCheck", ChecksGlyph);
export const CheckCircle2 = filledIcon("CheckCircle2", CheckCircleGlyph);
export const CheckSquare = filledIcon("CheckSquare", CheckSquareGlyph);
export const ChevronDown = filledIcon("ChevronDown", CaretDownGlyph);
export const ChevronRight = filledIcon("ChevronRight", CaretRightGlyph);
export const CircleCheck = filledIcon("CircleCheck", CheckCircleGlyph);
export const Clock3 = filledIcon("Clock3", ClockGlyph);
export const ContactRound = filledIcon("ContactRound", AddressBookGlyph);
export const Copy = filledIcon("Copy", CopyGlyph);
export const CreditCard = filledIcon("CreditCard", CreditCardGlyph);
export const Crown = filledIcon("Crown", CrownGlyph);
export const Download = filledIcon("Download", DownloadSimpleGlyph);
export const Eye = filledIcon("Eye", EyeGlyph);
export const EyeOff = filledIcon("EyeOff", EyeSlashGlyph);
export const FileText = filledIcon("FileText", FileTextGlyph);
export const Files = filledIcon("Files", FilesGlyph);
export const Grid2X2 = filledIcon("Grid2X2", SquaresFourGlyph);
export const History = filledIcon("History", ClockCounterClockwiseGlyph);
export const House = filledIcon("House", HouseGlyph);
export const LifeBuoy = filledIcon("LifeBuoy", LifebuoyGlyph);
export const LogOut = filledIcon("LogOut", SignOutGlyph);
export const Mail = filledIcon("Mail", EnvelopeSimpleGlyph);
export const MailCheck = filledIcon("MailCheck", EnvelopeSimpleOpenGlyph);
export const Monitor = filledIcon("Monitor", MonitorGlyph);
export const Moon = filledIcon("Moon", MoonGlyph);
export const MoveUpRight = filledIcon("MoveUpRight", ArrowUpRightGlyph);
export const Pencil = filledIcon("Pencil", PencilSimpleGlyph);
export const Plus = filledIcon("Plus", PlusGlyph);
export const Receipt = filledIcon("Receipt", ReceiptGlyph);
export const ReceiptText = filledIcon("ReceiptText", ReceiptGlyph);
export const ScanLine = filledIcon("ScanLine", ScanGlyph);
export const Search = filledIcon("Search", MagnifyingGlassGlyph);
export const Send = filledIcon("Send", PaperPlaneTiltGlyph);
export const Settings = filledIcon("Settings", GearGlyph);
export const Settings2 = filledIcon("Settings2", SlidersGlyph);
export const Share2 = filledIcon("Share2", ShareNetworkGlyph);
export const ShieldCheck = filledIcon("ShieldCheck", ShieldCheckGlyph);
export const Sparkles = filledIcon("Sparkles", SparkleGlyph);
export const Square = filledIcon("Square", SquareGlyph);
export const SquareCheck = filledIcon("SquareCheck", CheckSquareGlyph);
export const Sun = filledIcon("Sun", SunGlyph);
export const Trash2 = filledIcon("Trash2", TrashGlyph);
export const UserPlus = filledIcon("UserPlus", UserPlusGlyph);
export const UserRoundPlus = filledIcon("UserRoundPlus", UserPlusGlyph);
export const UsersRound = filledIcon("UsersRound", UsersGlyph);
export const Wallet = filledIcon("Wallet", WalletGlyph);
export const X = filledIcon("X", XGlyph);
