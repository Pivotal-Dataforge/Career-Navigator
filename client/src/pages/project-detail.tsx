import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import {
  Plus,
  ChevronLeft,
  MapPin,
  User,
  ChevronRight,
  Edit2,
  Trash2,
  Home,
  Droplets,
  ArrowRightLeft,
  Sofa,
  Briefcase,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Project, Room, RoomType, ProjectStatus } from "@shared/schema";
import { useState } from "react";

const roomSchema = z.object({
  name: z.string().min(1, "Room name is required"),
  type: z.string().default("other"),
  description: z.string().optional(),
  notes: z.string().optional(),
});

type RoomForm = z.infer<typeof roomSchema>;

const roomTypeLabels: Record<RoomType, string> = {
  private: "Private",
  wet_room: "Wet Room",
  circulation: "Circulation",
  living: "Living",
  office: "Office",
  other: "Other",
};

const roomTypeIcons: Record<RoomType, typeof Home> = {
  private: Home,
  wet_room: Droplets,
  circulation: ArrowRightLeft,
  living: Sofa,
  office: Briefcase,
  other: HelpCircle,
};

const statusLabels: Record<ProjectStatus, string> = {
  concept: "Concept",
  in_design: "In Design",
  approved: "Approved",
  executed: "Executed",
};

const statusColors: Record<ProjectStatus, string> = {
  concept: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  in_design: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  executed: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-300",
};

function RoomCard({ room, projectId }: { room: Room; projectId: string }) {
  const Icon = roomTypeIcons[room.type as RoomType] || HelpCircle;
  
  return (
    <Link href={`/project/${projectId}/room/${room.id}`}>
      <Card
        className="group p-5 cursor-pointer transition-all duration-200 hover-elevate border border-card-border"
        data-testid={`card-room-${room.id}`}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-base truncate" data-testid={`text-room-name-${room.id}`}>
              {room.name}
            </h3>
            <p className="text-sm text-muted-foreground">
              {roomTypeLabels[room.type as RoomType] || room.type}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
        </div>
        {room.description && (
          <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
            {room.description}
          </p>
        )}
      </Card>
    </Link>
  );
}

function RoomCardSkeleton() {
  return (
    <Card className="p-5 border border-card-border">
      <div className="flex items-center gap-4">
        <Skeleton className="w-12 h-12 rounded-lg" />
        <div className="flex-1">
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </Card>
  );
}

function EmptyRoomsState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 rounded-lg border border-dashed border-border">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Home className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium mb-1">No rooms yet</h3>
      <p className="text-muted-foreground text-center mb-4 max-w-sm text-sm">
        Add rooms to organize material selections by space
      </p>
      <Button onClick={onCreateClick} variant="outline" data-testid="button-create-first-room">
        <Plus className="w-4 h-4 mr-2" />
        Add Room
      </Button>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", id],
  });

  const { data: rooms, isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ["/api/projects", id, "rooms"],
  });

  const roomForm = useForm<RoomForm>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      name: "",
      type: "other",
      description: "",
      notes: "",
    },
  });

  const createRoomMutation = useMutation({
    mutationFn: async (data: RoomForm) => {
      return apiRequest("POST", `/api/projects/${id}/rooms`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", id, "rooms"] });
      setRoomDialogOpen(false);
      roomForm.reset();
      toast({
        title: "Room added",
        description: "The room has been added to your project.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add room. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      setLocation("/");
      toast({
        title: "Project deleted",
        description: "The project has been deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete project. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmitRoom = (data: RoomForm) => {
    createRoomMutation.mutate(data);
  };

  if (projectLoading) {
    return (
      <div className="min-h-full">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-5 w-64" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <RoomCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-medium mb-2">Project not found</h2>
          <p className="text-muted-foreground mb-4">
            The project you're looking for doesn't exist.
          </p>
          <Link href="/">
            <Button variant="outline">
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back to Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-to-projects">
              <ChevronLeft className="w-4 h-4 mr-1" />
              Projects
            </Button>
          </Link>
          
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-project-title">
                  {project.name}
                </h1>
                <Badge
                  variant="secondary"
                  className={`${statusColors[project.status as ProjectStatus]} border-0`}
                >
                  {statusLabels[project.status as ProjectStatus] || project.status}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {project.client && (
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    <span>{project.client}</span>
                  </div>
                )}
                {project.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{project.location}</span>
                  </div>
                )}
              </div>
              {project.notes && (
                <p className="text-sm text-muted-foreground mt-3 max-w-2xl">
                  {project.notes}
                </p>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid="button-delete-project">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Project</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this project? This action cannot be undone
                      and will remove all rooms and material selections.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteProjectMutation.mutate()}
                      className="bg-destructive text-destructive-foreground"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-medium">Rooms</h2>
          <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-room">
                <Plus className="w-4 h-4 mr-2" />
                Add Room
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Room</DialogTitle>
              </DialogHeader>
              <Form {...roomForm}>
                <form onSubmit={roomForm.handleSubmit(onSubmitRoom)} className="space-y-4 mt-4">
                  <FormField
                    control={roomForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Master Bathroom"
                            {...field}
                            data-testid="input-room-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={roomForm.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room Type</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-room-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="private">Private</SelectItem>
                            <SelectItem value="wet_room">Wet Room</SelectItem>
                            <SelectItem value="circulation">Circulation</SelectItem>
                            <SelectItem value="living">Living</SelectItem>
                            <SelectItem value="office">Office</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={roomForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief description of the room"
                            className="resize-none"
                            {...field}
                            data-testid="textarea-room-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRoomDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createRoomMutation.isPending}
                      data-testid="button-submit-room"
                    >
                      {createRoomMutation.isPending ? "Adding..." : "Add Room"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {roomsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <RoomCardSkeleton key={i} />
            ))}
          </div>
        ) : rooms && rooms.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} projectId={id!} />
            ))}
          </div>
        ) : (
          <EmptyRoomsState onCreateClick={() => setRoomDialogOpen(true)} />
        )}
      </div>
    </div>
  );
}
