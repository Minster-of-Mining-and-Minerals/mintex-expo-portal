"use client";

import {
	ColumnDef,
	flexRender,
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";

// Update these import paths to match your project structure
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"; // Update path
import { Button } from "@/components/ui/button"; // Update path
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"; // Update path
import {
	DoubleArrowLeftIcon,
	DoubleArrowRightIcon,
} from "@radix-ui/react-icons";

interface DataTableProps<TData, TValue> {
	columns: ColumnDef<TData, TValue>[];
	data: TData[];
	totalPageCount?: number;
	handlePagination: (index: number, pageSize: number) => void;
	tablePageSize: number;
	currentIndex: number;
	isLoading?: boolean;
}

export function DataTable<TData, TValue>({
	columns,
	data,
	totalPageCount = 5,
	handlePagination,
	tablePageSize,
	currentIndex,
	isLoading = false,
}: DataTableProps<TData, TValue>) {
	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		manualPagination: true,
		pageCount: totalPageCount,
		state: {
			pagination: {
				pageIndex: currentIndex,
				pageSize: tablePageSize,
			},
		},
		onPaginationChange: (updater) => {
			if (typeof updater === "function") {
				const newState = updater({
					pageIndex: currentIndex,
					pageSize: tablePageSize,
				});
				handlePagination(newState.pageIndex, newState.pageSize);
			} else {
				handlePagination(updater.pageIndex, updater.pageSize);
			}
		},
	});

	return (
		<div className="overflow-x-auto w-full">
			<Table className="border-separate border-spacing-y-2.5 min-w-full">
				<TableHeader>
					{table.getHeaderGroups().map((headerGroup) => (
						<TableRow
							key={headerGroup.id}
							className="bg-gradient-to-r from-[#D4AF37]/25 via-[#C5A028]/30 to-[#D4AF37]/25 border border-[rgba(212,175,55,0.35)] rounded-xl overflow-hidden"
						>
							{headerGroup.headers.map((header) => {
								return (
									<TableHead
										key={header.id}
										className="text-[#F0D77A] font-bold text-xs uppercase tracking-wider first:rounded-l-xl last:rounded-r-xl py-4 px-4"
									>
										{header.isPlaceholder
											? null
											: flexRender(
												header.column.columnDef.header,
												header.getContext()
											)}
									</TableHead>
								);
							})}
						</TableRow>
					))}
				</TableHeader>
				<TableBody className="divide-none">
					{isLoading ? (
						<TableRow>
							<TableCell colSpan={columns.length} className="h-24 text-center text-[#D1D5DB]">
								Loading…
							</TableCell>
						</TableRow>
					) : table.getRowModel().rows?.length ? (
						table.getRowModel().rows.map((row, i) => (
							<TableRow
								key={row.id}
								data-state={row.getIsSelected() ? "selected" : undefined}
								className={`
									bg-[#0B1527] even:bg-[#101D33] text-white border border-[rgba(212,175,55,0.12)]
									hover:bg-[rgba(212,175,55,0.15)] hover:border-[rgba(212,175,55,0.4)]
									data-[state=selected]:bg-[rgba(212,175,55,0.25)]
									transition-all duration-150 shadow-sm
									${i === 0 ? "first:rounded-t-xl" : "rounded-lg"}
									${i === table.getRowModel().rows.length - 1 ? "last:rounded-b-xl" : "rounded-xl"}
								`}
							>
								{row.getVisibleCells().map((cell) => (
									<TableCell key={cell.id} className="px-4 py-3.5 text-white font-medium text-sm">
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</TableCell>
								))}
							</TableRow>
						))
					) : (
						<TableRow>
							<TableCell colSpan={columns.length} className="h-24 text-center text-[#9CA3AF]">
								No results found.
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
			<div className="flex flex-wrap pb-1 justify-end items-center gap-2 mt-4 text-[#D1D5DB]">
				<div>
					<Select
						value={`${table.getState().pagination.pageSize}`}
						onValueChange={(value) => {
							table.setPageSize(Number(value));
						}}
					>
						<SelectTrigger className="h-8 w-[74px] bg-[#07101E] text-white border-[rgba(212,175,55,0.3)] hover:border-[#D4AF37]">
							<SelectValue placeholder={table.getState().pagination.pageSize} />
						</SelectTrigger>
						<SelectContent side="top" className="bg-[#0D1829] border border-[rgba(212,175,55,0.3)] text-white">
							{[10, 20, 30, 40, 50, 100, 1000, 2000].map((pageSize) => (
								<SelectItem key={pageSize} value={`${pageSize}`} className="text-white hover:bg-[rgba(212,175,55,0.2)] hover:text-white">
									{pageSize}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="flex w-[110px] items-center justify-center text-sm font-medium text-[#D1D5DB]">
					Page {table.getState().pagination.pageIndex + 1} of{" "}
					{table.getPageCount()}
				</div>
				<div className="flex items-center space-x-2">
					<Button
						variant="outline"
						className="hidden h-8 w-8 p-0 lg:flex border-[rgba(212,175,55,0.35)] bg-[#07101E] text-white hover:bg-[rgba(212,175,55,0.2)] hover:border-[#D4AF37] hover:text-white"
						onClick={() => table.setPageIndex(0)}
						disabled={!table.getCanPreviousPage()}
					>
						<span className="sr-only">Go to first page</span>
						<DoubleArrowLeftIcon className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						className="h-8 w-8 p-0 border-[rgba(212,175,55,0.35)] bg-[#07101E] text-white hover:bg-[rgba(212,175,55,0.2)] hover:border-[#D4AF37] hover:text-white"
						onClick={() => table.previousPage()}
						disabled={!table.getCanPreviousPage()}
					>
						<span className="sr-only">Go to previous page</span>
						<ChevronLeftIcon className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						className="h-8 w-8 p-0 border-[rgba(212,175,55,0.35)] bg-[#07101E] text-white hover:bg-[rgba(212,175,55,0.2)] hover:border-[#D4AF37] hover:text-white"
						onClick={() => {
							table.nextPage();
						}}
						disabled={!table.getCanNextPage()}
					>
						<span className="sr-only">Go to next page</span>
						<ChevronRightIcon className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						className="hidden h-8 w-8 p-0 lg:flex border-[rgba(212,175,55,0.35)] bg-[#07101E] text-white hover:bg-[rgba(212,175,55,0.2)] hover:border-[#D4AF37] hover:text-white"
						onClick={() => table.setPageIndex(table.getPageCount() - 1)}
						disabled={!table.getCanNextPage()}
					>
						<span className="sr-only">Go to last page</span>
						<DoubleArrowRightIcon className="h-4 w-4" />
					</Button>
				</div>
			</div>
		</div>
	);
}

