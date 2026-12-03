package com.manns.api.facade;

import com.manns.api.dto.DashboardResponse;
import com.manns.api.service.DashboardService;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class DashboardFacade {

    private final DashboardService dashboardService;

    public DashboardFacade(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    public DashboardResponse obterDashboard(UUID usuarioId, Integer mes, Integer ano) {
        return dashboardService.montarDashboard(usuarioId, mes, ano);
    }
}
