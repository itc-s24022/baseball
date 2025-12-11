"use client";

import { useEffect, useState } from "react";
import { DaySchedule } from "@/types/schedule";
import Calendar from "./components/Calendar";
import GridCalendar from "./components/GridCalendar";
import YearSelector from "./components/YearSelector";
import MonthSelector from "./components/MonthSelector";
import SearchBar from "./components/SearchBar";
import EnhancedPage from './enhanced-page';


export default function Page() {
    return <EnhancedPage />;
}