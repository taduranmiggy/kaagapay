<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\ImmunizationRecord;
use App\Models\PrenatalRecord;
use App\Models\FamilyPlanningRecord;
use App\Models\Referral;
use App\Models\MedicalCertificate;
use App\Models\VitalSign;
use App\Models\User;
use App\Models\Queue;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportService
{
    /**
     * Generate daily summary report.
     */
    public function generateDailySummary(?int $rhu = null, ?Carbon $date = null): array
    {
        $date = $date ?? now();
        $query = fn($q) => $rhu ? $q->where('rhu_assigned', $rhu) : $q;

        return [
            'date' => $date->toDateString(),
            'rhu' => $rhu,
            'appointments' => [
                'total' => $query(Appointment::query())->whereDate('appointment_date', $date)->count(),
                'completed' => $query(Appointment::query())->whereDate('appointment_date', $date)->where('status', 'completed')->count(),
                'cancelled' => $query(Appointment::query())->whereDate('appointment_date', $date)->where('status', 'cancelled')->count(),
                'no_show' => $query(Appointment::query())->whereDate('appointment_date', $date)->where('status', 'no_show')->count(),
            ],
            'consultations' => [
                'total' => $query(Consultation::query())->whereDate('created_at', $date)->count(),
            ],
            'vital_signs' => [
                'total' => $query(VitalSign::query())->whereDate('recorded_at', $date)->count(),
            ],
            'immunizations' => [
                'total' => $query(ImmunizationRecord::query())->whereDate('date_given', $date)->count(),
            ],
            'prenatal_visits' => [
                'total' => DB::table('prenatal_visits')
                    ->join('prenatal_records', 'prenatal_visits.prenatal_record_id', '=', 'prenatal_records.id')
                    ->when($rhu, fn($q) => $q->where('prenatal_records.rhu_assigned', $rhu))
                    ->whereDate('prenatal_visits.visit_date', $date)
                    ->count(),
            ],
            'fp_services' => [
                'total' => DB::table('family_planning_services')
                    ->join('family_planning_records', 'family_planning_services.fp_record_id', '=', 'family_planning_records.id')
                    ->when($rhu, fn($q) => $q->where('family_planning_records.rhu_assigned', $rhu))
                    ->whereDate('family_planning_services.service_date', $date)
                    ->count(),
            ],
            'referrals' => [
                'total' => $query(Referral::query())->whereDate('created_at', $date)->count(),
                'emergency' => $query(Referral::query())->whereDate('created_at', $date)->where('referral_type', 'emergency')->count(),
            ],
            'certificates' => [
                'issued' => $query(MedicalCertificate::query())->whereDate('issued_at', $date)->count(),
                'revenue' => $query(MedicalCertificate::query())->whereDate('issued_at', $date)->where('fee_paid', true)->sum('fee_amount'),
            ],
            'queue' => [
                'served' => $query(Queue::query())->whereDate('served_at', $date)->count(),
                'average_wait_time' => $this->calculateAverageWaitTime($rhu, $date),
            ],
        ];
    }

    /**
     * Generate monthly summary report.
     */
    public function generateMonthlySummary(?int $rhu = null, ?int $month = null, ?int $year = null): array
    {
        $month = $month ?? now()->month;
        $year = $year ?? now()->year;
        $startDate = Carbon::create($year, $month, 1)->startOfMonth();
        $endDate = $startDate->copy()->endOfMonth();
        
        $query = fn($q) => $rhu ? $q->where('rhu_assigned', $rhu) : $q;

        return [
            'period' => [
                'month' => $month,
                'year' => $year,
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
            ],
            'rhu' => $rhu,
            'patients' => [
                'total' => User::where('role', 'user')->when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))->count(),
                'new_this_month' => User::where('role', 'user')
                    ->when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))
                    ->whereBetween('created_at', [$startDate, $endDate])
                    ->count(),
            ],
            'appointments' => [
                'total' => $query(Appointment::query())->whereBetween('appointment_date', [$startDate, $endDate])->count(),
                'completed' => $query(Appointment::query())->whereBetween('appointment_date', [$startDate, $endDate])->where('status', 'completed')->count(),
                'completion_rate' => $this->calculateCompletionRate($rhu, $startDate, $endDate),
            ],
            'immunizations' => [
                'total' => $query(ImmunizationRecord::query())->whereBetween('date_given', [$startDate, $endDate])->count(),
                'by_vaccine' => $query(ImmunizationRecord::query())
                    ->whereBetween('date_given', [$startDate, $endDate])
                    ->selectRaw('vaccine_name, COUNT(*) as count')
                    ->groupBy('vaccine_name')
                    ->pluck('count', 'vaccine_name'),
            ],
            'prenatal' => [
                'active_pregnancies' => $query(PrenatalRecord::query())->active()->count(),
                'new_enrollments' => $query(PrenatalRecord::query())->whereBetween('created_at', [$startDate, $endDate])->count(),
                'deliveries' => $query(PrenatalRecord::query())
                    ->where('status', 'delivered')
                    ->whereBetween('delivery_date', [$startDate, $endDate])
                    ->count(),
                'high_risk' => $query(PrenatalRecord::query())->active()->highRisk()->count(),
            ],
            'family_planning' => [
                'active_clients' => $query(FamilyPlanningRecord::query())->active()->count(),
                'new_acceptors' => $query(FamilyPlanningRecord::query())
                    ->where('client_type', 'new_acceptor')
                    ->whereBetween('date_of_enrollment', [$startDate, $endDate])
                    ->count(),
                'by_method' => $query(FamilyPlanningRecord::query())
                    ->active()
                    ->selectRaw('method, COUNT(*) as count')
                    ->groupBy('method')
                    ->pluck('count', 'method'),
            ],
            'referrals' => [
                'total' => $query(Referral::query())->whereBetween('created_at', [$startDate, $endDate])->count(),
                'emergency' => $query(Referral::query())->whereBetween('created_at', [$startDate, $endDate])->where('referral_type', 'emergency')->count(),
                'completed' => $query(Referral::query())->whereBetween('completed_at', [$startDate, $endDate])->count(),
            ],
            'certificates' => [
                'total_issued' => $query(MedicalCertificate::query())->whereBetween('issued_at', [$startDate, $endDate])->count(),
                'total_revenue' => $query(MedicalCertificate::query())
                    ->whereBetween('issued_at', [$startDate, $endDate])
                    ->where('fee_paid', true)
                    ->sum('fee_amount'),
                'by_type' => $query(MedicalCertificate::query())
                    ->whereBetween('issued_at', [$startDate, $endDate])
                    ->selectRaw('certificate_type, COUNT(*) as count')
                    ->groupBy('certificate_type')
                    ->pluck('count', 'certificate_type'),
            ],
        ];
    }

    /**
     * Generate morbidity report.
     */
    public function generateMorbidityReport(?int $rhu = null, Carbon $startDate, Carbon $endDate): array
    {
        $consultations = Consultation::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))
            ->whereBetween('created_at', [$startDate, $endDate])
            ->whereNotNull('diagnosis')
            ->get();

        $diagnoses = [];
        foreach ($consultations as $consultation) {
            $diagnosis = strtolower(trim($consultation->diagnosis));
            if (!isset($diagnoses[$diagnosis])) {
                $diagnoses[$diagnosis] = 0;
            }
            $diagnoses[$diagnosis]++;
        }

        arsort($diagnoses);

        return [
            'period' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
            ],
            'rhu' => $rhu,
            'total_consultations' => $consultations->count(),
            'diagnoses' => array_slice($diagnoses, 0, 50, true),
        ];
    }

    /**
     * Generate population demographics report.
     */
    public function generateDemographicsReport(?int $rhu = null): array
    {
        $query = User::where('role', 'user')
            ->when($rhu, fn($q) => $q->where('rhu_assigned', $rhu));

        $patients = $query->get();

        // Age distribution
        $ageDistribution = [
            '0-4' => 0,
            '5-14' => 0,
            '15-24' => 0,
            '25-44' => 0,
            '45-59' => 0,
            '60+' => 0,
        ];

        foreach ($patients as $patient) {
            if (!$patient->birthdate) continue;
            $age = $patient->birthdate->age;
            
            if ($age <= 4) $ageDistribution['0-4']++;
            elseif ($age <= 14) $ageDistribution['5-14']++;
            elseif ($age <= 24) $ageDistribution['15-24']++;
            elseif ($age <= 44) $ageDistribution['25-44']++;
            elseif ($age <= 59) $ageDistribution['45-59']++;
            else $ageDistribution['60+']++;
        }

        // Gender distribution
        $genderDistribution = $patients->groupBy('sex')->map->count();

        // By barangay
        $byBarangay = $query->clone()
            ->join('patient_profiles', 'users.id', '=', 'patient_profiles.user_id')
            ->selectRaw('patient_profiles.barangay, COUNT(*) as count')
            ->groupBy('patient_profiles.barangay')
            ->pluck('count', 'barangay');

        return [
            'rhu' => $rhu,
            'total_patients' => $patients->count(),
            'age_distribution' => $ageDistribution,
            'gender_distribution' => $genderDistribution,
            'by_barangay' => $byBarangay,
        ];
    }

    /**
     * Generate EPI (Immunization) report.
     */
    public function generateImmunizationReport(?int $rhu = null, Carbon $startDate, Carbon $endDate): array
    {
        $query = ImmunizationRecord::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))
            ->whereBetween('date_given', [$startDate, $endDate]);

        $byVaccine = $query->clone()
            ->selectRaw('vaccine_name, dose_number, COUNT(*) as count')
            ->groupBy('vaccine_name', 'dose_number')
            ->get()
            ->groupBy('vaccine_name')
            ->map(fn($group) => $group->pluck('count', 'dose_number'));

        return [
            'period' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
            ],
            'rhu' => $rhu,
            'total_vaccinations' => $query->clone()->count(),
            'by_vaccine_and_dose' => $byVaccine,
            'unique_patients' => $query->clone()->distinct('patient_id')->count(),
        ];
    }

    /**
     * Generate maternal health report.
     */
    public function generateMaternalReport(?int $rhu = null, Carbon $startDate, Carbon $endDate): array
    {
        $query = PrenatalRecord::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu));

        return [
            'period' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
            ],
            'rhu' => $rhu,
            'active_pregnancies' => $query->clone()->active()->count(),
            'new_enrollments' => $query->clone()->whereBetween('created_at', [$startDate, $endDate])->count(),
            'high_risk' => $query->clone()->active()->highRisk()->count(),
            'deliveries' => [
                'total' => $query->clone()->where('status', 'delivered')->whereBetween('delivery_date', [$startDate, $endDate])->count(),
                'live_births' => $query->clone()->where('delivery_outcome', 'live_birth')->whereBetween('delivery_date', [$startDate, $endDate])->count(),
                'stillbirths' => $query->clone()->where('delivery_outcome', 'stillbirth')->whereBetween('delivery_date', [$startDate, $endDate])->count(),
            ],
            'by_trimester' => [
                'first' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 1)->count(),
                'second' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 2)->count(),
                'third' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 3)->count(),
            ],
        ];
    }

    /**
     * Generate family planning report.
     */
    public function generateFamilyPlanningReport(?int $rhu = null, Carbon $startDate, Carbon $endDate): array
    {
        $query = FamilyPlanningRecord::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu));

        return [
            'period' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
            ],
            'rhu' => $rhu,
            'active_clients' => $query->clone()->active()->count(),
            'new_acceptors' => $query->clone()
                ->where('client_type', 'new_acceptor')
                ->whereBetween('date_of_enrollment', [$startDate, $endDate])
                ->count(),
            'dropouts' => $query->clone()
                ->where('status', 'discontinued')
                ->whereBetween('discontinuation_date', [$startDate, $endDate])
                ->count(),
            'by_method' => $query->clone()
                ->active()
                ->selectRaw('method, COUNT(*) as count')
                ->groupBy('method')
                ->pluck('count', 'method'),
            'modern_method_users' => $query->clone()->active()->modernMethod()->count(),
            'natural_method_users' => $query->clone()->active()
                ->whereIn('method', ['bbt', 'cmm', 'sdm', 'lam'])
                ->count(),
        ];
    }

    /**
     * Calculate average wait time for queue.
     */
    protected function calculateAverageWaitTime(?int $rhu, Carbon $date): ?float
    {
        $queues = Queue::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))
            ->whereDate('served_at', $date)
            ->whereNotNull('served_at')
            ->get();

        if ($queues->isEmpty()) {
            return null;
        }

        $totalMinutes = 0;
        $count = 0;

        foreach ($queues as $queue) {
            if ($queue->check_in_time && $queue->served_at) {
                $totalMinutes += $queue->check_in_time->diffInMinutes($queue->served_at);
                $count++;
            }
        }

        return $count > 0 ? round($totalMinutes / $count, 1) : null;
    }

    /**
     * Calculate appointment completion rate.
     */
    protected function calculateCompletionRate(?int $rhu, Carbon $startDate, Carbon $endDate): float
    {
        $query = Appointment::when($rhu, fn($q) => $q->where('rhu_assigned', $rhu))
            ->whereBetween('appointment_date', [$startDate, $endDate]);

        $total = $query->clone()->count();
        $completed = $query->clone()->where('status', 'completed')->count();

        return $total > 0 ? round(($completed / $total) * 100, 2) : 0;
    }
}
