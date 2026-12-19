"use client";

import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/**
 * A list (or a grid of cards) the admin puts in order by dragging the grip (mouse or finger), or with the arrow keys on the focused grip.
 * `onChange` follows every move; `onDone` fires once the item is let go, which is when a list saves.
 */
export function SortableList<T>({
  items,
  getKey,
  onChange,
  onDone,
  label,
  disabled,
  grid,
  className,
  itemClassName,
  as = "ul",
  children,
}: {
  items: T[];
  getKey: (item: T) => string;
  onChange: (items: T[]) => void;
  onDone?: (items: T[]) => void;
  /** What one item is called, for the grip's label: "bộ từ", "câu". */
  label: string;
  /** Dragging off (e.g. while the list is filtered): the grips are hidden. */
  disabled?: boolean;
  /** Items sit in rows and columns instead of one under the other. */
  grid?: boolean;
  className?: string;
  itemClassName?: string | ((item: T) => string | undefined);
  as?: "ul" | "ol";
  children: (item: T, grip: React.ReactNode, index: number) => React.ReactNode;
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
    onDone?.(next);
  };
  return (
    <Reorder.Group as={as} axis={grid ? "xy" : "y"} values={items} onReorder={onChange} className={className}>
      {items.map((item, i) => (
        <Row
          key={getKey(item)}
          item={item}
          className={typeof itemClassName === "function" ? itemClassName(item) : itemClassName}
          onDone={() => onDone?.(items)}
        >
          {(controls) =>
            children(
              item,
              disabled ? null : (
                <button
                  type="button"
                  aria-label={`Kéo để đổi thứ tự ${label} thứ ${i + 1}. Dùng phím mũi tên để di chuyển`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    controls.start(e);
                  }}
                  onKeyDown={(e) => {
                    const back = e.key === "ArrowUp" || (grid && e.key === "ArrowLeft");
                    if (!back && e.key !== "ArrowDown" && !(grid && e.key === "ArrowRight")) return;
                    e.preventDefault();
                    move(i, i + (back ? -1 : 1));
                    // Keep the focus on the same item after it moved.
                    const el = e.currentTarget;
                    requestAnimationFrame(() => el.focus());
                  }}
                  data-no-press
                  className="grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-pink active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" aria-hidden />
                </button>
              ),
              i,
            )
          }
        </Row>
      ))}
    </Reorder.Group>
  );
}

function Row<T>({ item, className, onDone, children }: { item: T; className?: string; onDone: () => void; children: (c: ReturnType<typeof useDragControls>) => React.ReactNode }) {
  const controls = useDragControls();
  const [lifted, setLifted] = useState(false);
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setLifted(true)}
      onDragEnd={() => {
        setLifted(false);
        onDone();
      }}
      // Lifted while dragged: a little scale and a shadow on a solid card, so it reads as picked up.
      whileDrag={{ scale: 1.015 }}
      className={cn("relative", lifted && "z-10 rounded-2xl bg-surface-solid shadow-[0_12px_28px_-14px_rgba(0,0,0,.4)]", className)}
    >
      {children(controls)}
    </Reorder.Item>
  );
}
