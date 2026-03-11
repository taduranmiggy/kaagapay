<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Record;
use Illuminate\Http\Request;

class RecordController extends Controller
{
    /**
     * Get all records with filtering
     */
    public function index(Request $request)
    {
        $query = Record::query();

        // Regular users can only see their own records
        if (!$request->user()->isAdmin() && !$request->user()->isStaff()) {
            $query->where('user_id', $request->user()->id);
        }

        // Staff can filter by their assigned RHU
        if ($request->user()->isStaff() && $request->user()->rhu_assigned) {
            $query->where('rhu_assigned', $request->user()->rhu_assigned);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('record_type')) {
            $query->where('record_type', $request->record_type);
        }

        if ($request->has('rhu_assigned')) {
            $query->where('rhu_assigned', $request->rhu_assigned);
        }

        return response()->json([
            'records' => $query->with('user', 'attachments')->paginate($request->get('per_page', 15)),
        ]);
    }

    /**
     * Create a new record
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'record_type' => 'required|string',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'data' => 'nullable|json',
            'rhu_assigned' => 'required|in:RHU1,RHU2',
        ]);

        $record = Record::create([
            'user_id' => $request->user()->id,
            'record_type' => $validated['record_type'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'data' => $validated['data'] ?? null,
            'rhu_assigned' => $validated['rhu_assigned'],
            'status' => Record::STATUS_DRAFT,
        ]);

        return response()->json([
            'message' => 'Record created successfully',
            'record' => $record,
        ], 201);
    }

    /**
     * Get a specific record
     */
    public function show(Record $record, Request $request)
    {
        $this->authorizeRecord($record, $request->user());

        return response()->json([
            'record' => $record->load('user', 'attachments'),
        ]);
    }

    /**
     * Update a record
     */
    public function update(Record $record, Request $request)
    {
        $this->authorizeRecord($record, $request->user());

        // Users can only edit draft records
        if ($record->user_id === $request->user()->id && $record->status !== Record::STATUS_DRAFT) {
            return response()->json(['message' => 'Cannot edit submitted records'], 422);
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'data' => 'nullable|json',
            'status' => $request->user()->isAdmin() || $request->user()->isStaff() ? 'sometimes|in:draft,submitted,approved,rejected' : 'nullable',
        ]);

        $record->update($validated);

        return response()->json([
            'message' => 'Record updated successfully',
            'record' => $record,
        ]);
    }

    /**
     * Submit a record
     */
    public function submit(Record $record, Request $request)
    {
        if ($record->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($record->status !== Record::STATUS_DRAFT) {
            return response()->json(['message' => 'Only draft records can be submitted'], 422);
        }

        $record->update([
            'status' => Record::STATUS_SUBMITTED,
            'submitted_at' => now(),
        ]);

        return response()->json([
            'message' => 'Record submitted successfully',
            'record' => $record,
        ]);
    }

    /**
     * Approve a record (Staff/Admin only)
     */
    public function approve(Record $record, Request $request)
    {
        if (!$request->user()->isAdmin() && !$request->user()->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $record->update(['status' => Record::STATUS_APPROVED]);

        return response()->json([
            'message' => 'Record approved successfully',
            'record' => $record,
        ]);
    }

    /**
     * Reject a record (Staff/Admin only)
     */
    public function reject(Record $record, Request $request)
    {
        if (!$request->user()->isAdmin() && !$request->user()->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'reason' => 'required|string',
        ]);

        $record->update([
            'status' => Record::STATUS_REJECTED,
            'notes' => $validated['reason'],
        ]);

        return response()->json([
            'message' => 'Record rejected successfully',
            'record' => $record,
        ]);
    }

    /**
     * Delete a record
     */
    public function destroy(Record $record, Request $request)
    {
        $this->authorizeRecord($record, $request->user());

        $record->delete();

        return response()->json(['message' => 'Record deleted successfully']);
    }

    /**
     * Authorize record access
     */
    private function authorizeRecord($record, $user)
    {
        if ($user->id !== $record->user_id && !$user->isAdmin() && !($user->isStaff() && $user->rhu_assigned === $record->rhu_assigned)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
    }
}
