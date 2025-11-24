'use client';

import React, { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  addMonths,
  subMonths,
  getDay, // Import getDay
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Task } from '@/services/task.service';

interface CalendarProps {
  tasks: Task[];
  onDateSelect?: (date: Date) => void; // Optional: Add callback for date selection
}

export default function Calendar({ tasks, onDateSelect }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Calculate the day of the week for the first day of the month (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  const startingDayIndex = getDay(monthStart);

  const getTasksForDay = (date: Date) => {
    return tasks.filter(task => {
      // Ensure task dates are valid Date objects
      try {
        const taskStartDate = new Date(task.startDate);
        const taskEndDate = new Date(task.endDate);

        // Check if dates are valid before comparison
        if (isNaN(taskStartDate.getTime()) || isNaN(taskEndDate.getTime())) {
          console.warn(`Invalid date format for task: ${task.title}`);
          return false;
        }

        // Normalize date to ignore time component for range checks if needed,
        // but keep time for same-day checks if start/end times matter.
        // For simplicity here, we use isSameDay which ignores time.
        // If a task spans multiple days, check if the date falls within the range.
        const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const taskStartOnly = new Date(taskStartDate.getFullYear(), taskStartDate.getMonth(), taskStartDate.getDate());
        const taskEndOnly = new Date(taskEndDate.getFullYear(), taskEndDate.getMonth(), taskEndDate.getDate());


        return (
          isSameDay(date, taskStartDate) || // Starts on this day
          isSameDay(date, taskEndDate) ||   // Ends on this day
          (dateOnly > taskStartOnly && dateOnly < taskEndOnly) // Falls between start and end (exclusive)
        );
      } catch (e) {
        console.error("Error processing task date:", task, e);
        return false;
      }
    });
  };

  const getTaskColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500 hover:bg-green-600';
      case 'overdue':
        return 'bg-red-500 hover:bg-red-600';
      case 'pending':
      default: // Treat unknown statuses as pending or a default color
        return 'bg-blue-500 hover:bg-blue-600';
    }
  };

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const handleDateClick = (date: Date) => {
    onDateSelect?.(date); // Call the callback if provided
    // You could add logic here, e.g., open a modal to add a task for this date
    console.log("Selected date:", date);
  };


  return (
    <div className="p-4 bg-white rounded-lg shadow"> {/* Added background and shadow */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-semibold text-gray-800"> {/* Adjusted text size */}
          {format(currentDate, 'MMMM yyyy')}
        </h2>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft className="h-5 w-5" /> {/* Slightly larger icon */}
          </Button>
          <Button variant="outline" size="icon" onClick={nextMonth} aria-label="Next month">
            <ChevronRight className="h-5 w-5" /> {/* Slightly larger icon */}
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-px border border-gray-200 bg-gray-200"> {/* Use gap-px for thin lines */}
        {/* Weekday Headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div
            key={day}
            className="p-2 text-center text-xs font-medium text-gray-500 bg-gray-50" /* Adjusted styling */
          >
            {day}
          </div>
        ))}

        {/* Padding Days before the start of the month */}
        {Array.from({ length: startingDayIndex }).map((_, index) => (
          <div
            key={`padding-${index}`}
            className="min-h-[100px] md:min-h-[120px] bg-gray-50" /* Padding cells styling */
          />
        ))}

        {/* Actual Days of the Month */}
        {daysInMonth.map((date) => {
          const dayTasks = getTasksForDay(date);
          const isToday = isSameDay(date, new Date()); // Check if it's today

          return (
            <div
              key={date.toString()}
              className={cn(
                'min-h-[100px] md:min-h-[120px] p-1.5 bg-white relative flex flex-col cursor-pointer hover:bg-gray-100 transition-colors duration-150', // Base styling for day cells
                // Removed !isCurrentMonth check as daysInMonth only contains current month days
                isToday && 'bg-blue-50', // Highlight today
              )}
              onClick={() => handleDateClick(date)} // Add click handler
              role="button" // Semantics
              tabIndex={0} // Make it focusable
              aria-label={`Date ${format(date, 'do MMMM yyyy')}, ${dayTasks.length} tasks`}
            >
              {/* Day Number */}
              <span
                className={cn(
                  'text-xs md:text-sm font-medium self-end mb-1', // Position day number top-right
                  isToday ? 'text-blue-600 font-bold' : 'text-gray-700',
                )}
              >
                {format(date, 'd')}
              </span>
              {/* Task Indicators */}
              <div className="mt-1 space-y-1 overflow-hidden flex-grow">
                {dayTasks.slice(0, 3).map((task) => ( // Limit displayed tasks
                  <div
                    key={task._id}
                    className={cn(
                      'text-[10px] md:text-xs p-1 rounded truncate text-white transition-colors duration-150',
                      getTaskColor(task.status)
                    )}
                    title={`${task.title} (${task.status})`}
                  >
                    {task.title}
                  </div>
                ))}
                {dayTasks.length > 3 && (
                   <div className="text-[10px] text-gray-500 mt-1 text-center">
                     + {dayTasks.length - 3} more
                   </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
