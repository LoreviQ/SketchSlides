import { useState, type ReactNode } from "react";
import {
    CheckIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    PencilIcon,
    TrashIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "../contexts/AppContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { CustomSchedule, IntervalGroup } from "../types/session";

interface ScheduleButtonProps {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    disabled?: boolean;
}

function ScheduleButton({ label, Icon, onClick, disabled }: ScheduleButtonProps) {
    return (
        <button
            type="button"
            className="icon-button"
            title={label}
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
        >
            <Icon className="size-5" />
        </button>
    );
}

export default function ScheduleSettings({ children }: { children: ReactNode }) {
    const {
        preferences: { schedules },
        updatePreferences,
    } = usePreferences();
    const { selectedSchedule, setSelectedSchedule } = useApp();
    const [editing, setEditing] = useState<CustomSchedule | null>(null);

    function save(schedule: CustomSchedule) {
        const updated =
            editing && schedules.includes(editing)
                ? schedules.map((item) => (item === editing ? schedule : item))
                : [...schedules, schedule];
        updatePreferences({ schedules: updated });
        setSelectedSchedule(schedule);
        setEditing(null);
    }

    function remove(schedule: CustomSchedule) {
        if (!window.confirm(`Delete the schedule “${schedule.title}”?`)) return;
        updatePreferences({ schedules: schedules.filter((item) => item !== schedule) });
        if (selectedSchedule === schedule) setSelectedSchedule(schedules[0]);
    }

    if (editing) {
        return <ScheduleEditor initial={editing} onSave={save} onCancel={() => setEditing(null)} />;
    }

    return (
        <>
            <fieldset className="min-w-0 space-y-2">
                <legend className="mb-2.5 font-semibold">Schedules</legend>
                {schedules.map((schedule, index) => {
                    const selected = selectedSchedule === schedule;
                    return (
                        <div key={index} className="flex items-center gap-1">
                            <button
                                className="choice tile min-w-0 flex-1 gap-3 px-3 py-2 text-left"
                                aria-pressed={selected}
                                onClick={() => setSelectedSchedule(schedule)}
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="block wrap-anywhere">{schedule.title}</span>
                                    {selected && (
                                        <span className="block text-sm font-normal text-zinc-300 wrap-anywhere">
                                            {schedule.intervals
                                                .map((group) => `${group.count} × ${group.timeString()}`)
                                                .join(" · ")}
                                        </span>
                                    )}
                                </span>
                                <span className="text-sm tabular-nums">{schedule.totalTimeString}</span>
                                {selected && <CheckIcon className="size-5 shrink-0" />}
                            </button>
                            {!schedule.isDefault && (
                                <>
                                    <ScheduleButton
                                        label={`Edit ${schedule.title}`}
                                        Icon={PencilIcon}
                                        onClick={() => setEditing(schedule)}
                                    />
                                    <ScheduleButton
                                        label={`Delete ${schedule.title}`}
                                        Icon={TrashIcon}
                                        onClick={() => remove(schedule)}
                                    />
                                </>
                            )}
                        </div>
                    );
                })}
                <button
                    className="min-h-11 rounded-lg px-2 text-sm text-blue-300 hover:bg-white/5"
                    onClick={() =>
                        setEditing(
                            new CustomSchedule(`Custom Schedule ${schedules.length}`, [new IntervalGroup(30000, 5)])
                        )
                    }
                >
                    + Create New Schedule
                </button>
            </fieldset>
            {children}
        </>
    );
}

interface EditorProps {
    initial: CustomSchedule;
    onSave: (schedule: CustomSchedule) => void;
    onCancel: () => void;
}

function ScheduleEditor({ initial, onSave, onCancel }: EditorProps) {
    const [title, setTitle] = useState(initial.title);
    const [intervals, setIntervals] = useState(initial.intervals);
    const [editing, setEditing] = useState<number | null>(null);
    const draft = new CustomSchedule(title.trim(), intervals);

    function move(index: number, offset: number) {
        const updated = [...intervals];
        const other = index + offset;
        [updated[index], updated[other]] = [updated[other], updated[index]];
        setIntervals(updated);
    }

    return (
        <section aria-label="Edit schedule" className="space-y-3">
            <label className="block font-semibold">
                Schedule name
                <input
                    className="mt-2 block min-h-11 w-full rounded-lg border border-zinc-600 bg-black/20 px-3 font-normal"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                />
            </label>
            <ol className="divide-y divide-zinc-700">
                {intervals.map((interval, index) => (
                    <li key={index} className="py-1">
                        {index === editing ? (
                            <IntervalEditor
                                interval={interval}
                                onApply={(group) => {
                                    setIntervals(intervals.map((item, i) => (i === index ? group : item)));
                                    setEditing(null);
                                }}
                                onCancel={() => setEditing(null)}
                            />
                        ) : (
                            <div className="flex items-center">
                                <span className="min-w-0 flex-1 pl-1 tabular-nums wrap-anywhere">
                                    {interval.count} × {interval.timeString()}
                                </span>
                                <ScheduleButton
                                    label="Move interval up"
                                    Icon={ChevronUpIcon}
                                    disabled={editing !== null || index === 0}
                                    onClick={() => move(index, -1)}
                                />
                                <ScheduleButton
                                    label="Move interval down"
                                    Icon={ChevronDownIcon}
                                    disabled={editing !== null || index === intervals.length - 1}
                                    onClick={() => move(index, 1)}
                                />
                                <ScheduleButton
                                    label="Edit interval"
                                    Icon={PencilIcon}
                                    disabled={editing !== null}
                                    onClick={() => setEditing(index)}
                                />
                                <ScheduleButton
                                    label="Remove interval"
                                    Icon={TrashIcon}
                                    disabled={editing !== null || intervals.length === 1}
                                    onClick={() => setIntervals(intervals.filter((_, i) => i !== index))}
                                />
                            </div>
                        )}
                    </li>
                ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between text-sm">
                <button
                    className="min-h-11 px-1 text-blue-300 disabled:text-zinc-500"
                    disabled={editing !== null}
                    onClick={() => setIntervals([...intervals, new IntervalGroup(30000, 5)])}
                >
                    + Add interval
                </button>
                <span className="text-zinc-300">Total time: {draft.totalTimeString}</span>
            </div>
            {!draft.isValid && (
                <p role="alert" className="text-sm text-amber-200">
                    Reduce the number or length of the intervals.
                </p>
            )}
            <div className="flex gap-3">
                <button className="choice flex-1 bg-white/7" onClick={onCancel}>
                    Cancel
                </button>
                <button
                    className="primary flex-2"
                    disabled={!draft.title || !draft.isValid || editing !== null}
                    onClick={() => onSave(draft)}
                >
                    Save Changes
                </button>
            </div>
        </section>
    );
}

interface IntervalEditorProps {
    interval: IntervalGroup;
    onApply: (group: IntervalGroup) => void;
    onCancel: () => void;
}

function IntervalEditor({ interval, onApply, onCancel }: IntervalEditorProps) {
    return (
        <form
            className="flex items-end gap-1 text-sm"
            onKeyDown={(event) => {
                if (event.key === "Escape") onCancel();
            }}
            onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const group = new IntervalGroup(
                    Math.round(Number(data.get("seconds")) * 1000),
                    Number(data.get("count"))
                );
                if (group.isValid) onApply(group);
            }}
        >
            <label className="min-w-0 flex-1">
                Slides
                <input
                    type="number"
                    aria-label="Number of slides"
                    name="count"
                    min="1"
                    max={Number.MAX_SAFE_INTEGER}
                    required
                    defaultValue={interval.count}
                    className="mt-1 min-h-11 w-full rounded-lg bg-black/30 px-2 text-base"
                />
            </label>
            <label className="min-w-0 flex-1">
                Seconds
                <input
                    type="number"
                    aria-label="Seconds per slide"
                    name="seconds"
                    min="0.001"
                    step="0.001"
                    max={Number.MAX_SAFE_INTEGER / 1000}
                    required
                    defaultValue={interval.interval / 1000}
                    className="mt-1 min-h-11 w-full rounded-lg bg-black/30 px-2 text-base"
                />
            </label>
            <button
                type="submit"
                className="icon-button text-blue-300"
                aria-label="Apply interval"
                title="Apply interval"
            >
                <CheckIcon className="size-6" />
            </button>
            <ScheduleButton label="Cancel interval edit" Icon={XMarkIcon} onClick={onCancel} />
        </form>
    );
}
