<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use Illuminate\Http\Request;

class AppointmentController extends Controller
{
    /**
     * Get all appointments with filtering
     */
    public function index(Request $request)
    {
        $query = Appointment::query();

        // Regular users can only see their own appointments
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

        if ($request->has('rhu_assigned')) {
            $query->where('rhu_assigned', $request->rhu_assigned);
        }

        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('scheduled_date', [$request->date_from, $request->date_to]);
        }

        return response()->json([
            'appointments' => $query->with('user', 'queue')->paginate($request->get('per_page', 15)),
        ]);
    }

    /**
     * Create a new appointment
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'appointment_type' => 'required|string',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'scheduled_date' => 'required|date|after:today',
            'scheduled_time' => 'required|date_format:H:i',
            'rhu_assigned' => 'required|in:RHU1,RHU2',
        ]);

        $appointment = Appointment::create([
            'user_id' => $request->user()->id,
            'appointment_type' => $validated['appointment_type'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'scheduled_date' => $validated['scheduled_date'],
            'scheduled_time' => $validated['scheduled_time'],
            'rhu_assigned' => $validated['rhu_assigned'],
            'status' => Appointment::STATUS_PENDING,
        ]);

        return response()->json([
            'message' => 'Appointment created successfully',
            'appointment' => $appointment,
        ], 201);
    }

    /**
     * Get a specific appointment
     */
    public function show(Appointment $appointment, Request $request)
    {
        $this->authorizeAppointment($appointment, $request->user());

        return response()->json([
            'appointment' => $appointment->load('user', 'queue'),
        ]);
    }

    /**
     * Update an appointment
     */
    public function update(Appointment $appointment, Request $request)
    {
        $this->authorizeAppointment($appointment, $request->user());

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'scheduled_date' => 'sometimes|date|after:today',
            'scheduled_time' => 'sometimes|date_format:H:i',
            'status' => 'sometimes|in:pending,confirmed,in_progress,completed,cancelled,no_show',
            'notes' => 'nullable|string',
        ]);

        $appointment->update($validated);

        return response()->json([
            'message' => 'Appointment updated successfully',
            'appointment' => $appointment,
        ]);
    }

    /**
     * Cancel an appointment
     */
    public function cancel(Appointment $appointment, Request $request)
    {
        $this->authorizeAppointment($appointment, $request->user());

        if ($appointment->status === Appointment::STATUS_COMPLETED) {
            return response()->json(['message' => 'Cannot cancel a completed appointment'], 422);
        }

        $appointment->update(['status' => Appointment::STATUS_CANCELLED]);

        return response()->json([
            'message' => 'Appointment cancelled successfully',
            'appointment' => $appointment,
        ]);
    }

    /**
     * Delete an appointment
     */
    public function destroy(Appointment $appointment, Request $request)
    {
        $this->authorizeAppointment($appointment, $request->user());

        $appointment->delete();

        return response()->json(['message' => 'Appointment deleted successfully']);
    }

    /**
     * Authorize appointment access
     */
    private function authorizeAppointment($appointment, $user)
    {
        if ($user->id !== $appointment->user_id && !$user->isAdmin() && !($user->isStaff() && $user->rhu_assigned === $appointment->rhu_assigned)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
    }
}
