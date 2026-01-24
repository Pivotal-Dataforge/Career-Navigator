import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import {
  Plus,
  ChevronLeft,
  Trash2,
  Package,
  Grid3X3,
  List,
  X,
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
import type { Room, Product, RoomMaterial, RoomMaterialWithProduct } from "@shared/schema";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const materialSchema = z.object({
  productId: z.string().min(1, "Please select a product"),
  finish: z.string().optional(),
  treatment: z.string().optional(),
  position: z.string().optional(),
  quantity: z.coerce.number().min(1).default(1),
  notes: z.string().optional(),
});

type MaterialForm = z.infer<typeof materialSchema>;

const finishLabels: Record<string, string> = {
  bronze: "Bronze",
  stainless_steel: "Stainless Steel",
  black_steel: "Black Steel",
  brass: "Brass",
  chrome: "Chrome",
  nickel: "Nickel",
  copper: "Copper",
};

const treatmentLabels: Record<string, string> = {
  matte: "Matte",
  polished: "Polished",
  brushed: "Brushed",
  satin: "Satin",
  antique: "Antique",
};

function MaterialCard({
  material,
  onDelete,
}: {
  material: RoomMaterialWithProduct;
  onDelete: () => void;
}) {
  return (
    <Card className="p-4 border border-card-border" data-testid={`card-material-${material.id}`}>
      <div className="flex gap-4">
        <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
          {material.product.imageUrl ? (
            <img
              src={material.product.imageUrl}
              alt={material.product.name}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <Package className="w-8 h-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-medium text-sm truncate" data-testid={`text-material-name-${material.id}`}>
                {material.product.name}
              </h4>
              {material.product.collection && (
                <p className="text-xs text-muted-foreground">
                  {material.product.collection}
                </p>
              )}
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 flex-shrink-0"
                  data-testid={`button-delete-material-${material.id}`}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove Material</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to remove this material from the room?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDelete}
                    className="bg-destructive text-destructive-foreground"
                  >
                    Remove
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {material.finish && (
              <Badge variant="secondary" className="text-xs">
                {finishLabels[material.finish] || material.finish}
              </Badge>
            )}
            {material.treatment && (
              <Badge variant="outline" className="text-xs">
                {treatmentLabels[material.treatment] || material.treatment}
              </Badge>
            )}
            {material.quantity && material.quantity > 1 && (
              <Badge variant="outline" className="text-xs">
                Qty: {material.quantity}
              </Badge>
            )}
          </div>
          {material.position && (
            <p className="text-xs text-muted-foreground mt-2">
              Position: {material.position}
            </p>
          )}
          {material.notes && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {material.notes}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

function MaterialListItem({
  material,
  onDelete,
}: {
  material: RoomMaterialWithProduct;
  onDelete: () => void;
}) {
  return (
    <div
      className="flex items-center gap-4 py-3 px-4 border-b border-border last:border-b-0"
      data-testid={`list-item-material-${material.id}`}
    >
      <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
        {material.product.imageUrl ? (
          <img
            src={material.product.imageUrl}
            alt={material.product.name}
            className="w-full h-full object-cover rounded-md"
          />
        ) : (
          <Package className="w-4 h-4 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className="font-medium text-sm">{material.product.name}</span>
        {material.product.collection && (
          <span className="text-muted-foreground"> · {material.product.collection}</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        {material.finish && (
          <span className="text-sm text-muted-foreground">
            {finishLabels[material.finish] || material.finish}
          </span>
        )}
        {material.treatment && (
          <span className="text-sm text-muted-foreground">
            {treatmentLabels[material.treatment] || material.treatment}
          </span>
        )}
        <span className="text-sm text-muted-foreground w-12 text-right">
          × {material.quantity || 1}
        </span>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Material</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to remove this material from the room?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-destructive text-destructive-foreground"
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function MaterialCardSkeleton() {
  return (
    <Card className="p-4 border border-card-border">
      <div className="flex gap-4">
        <Skeleton className="w-20 h-20 rounded-lg" />
        <div className="flex-1">
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-4 w-24 mb-3" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      </div>
    </Card>
  );
}

function EmptyMaterialsState({ onAddClick }: { onAddClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 rounded-lg border border-dashed border-border">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Package className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium mb-1">No materials selected</h3>
      <p className="text-muted-foreground text-center mb-4 max-w-sm text-sm">
        Add materials from the library to define finishes and placements
      </p>
      <Button onClick={onAddClick} variant="outline" data-testid="button-add-first-material">
        <Plus className="w-4 h-4 mr-2" />
        Add Material
      </Button>
    </div>
  );
}

export default function RoomDetailPage() {
  const { projectId, roomId } = useParams<{ projectId: string; roomId: string }>();
  const [, setLocation] = useLocation();
  const [materialDialogOpen, setMaterialDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { toast } = useToast();

  const { data: room, isLoading: roomLoading } = useQuery<Room>({
    queryKey: ["/api/rooms", roomId],
  });

  const { data: materials, isLoading: materialsLoading } = useQuery<RoomMaterialWithProduct[]>({
    queryKey: ["/api/rooms", roomId, "materials"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const materialForm = useForm<MaterialForm>({
    resolver: zodResolver(materialSchema),
    defaultValues: {
      productId: "",
      finish: "",
      treatment: "",
      position: "",
      quantity: 1,
      notes: "",
    },
  });

  const createMaterialMutation = useMutation({
    mutationFn: async (data: MaterialForm) => {
      return apiRequest("POST", `/api/rooms/${roomId}/materials`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "materials"] });
      setMaterialDialogOpen(false);
      materialForm.reset();
      setSelectedProduct(null);
      toast({
        title: "Material added",
        description: "The material has been added to this room.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add material. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMaterialMutation = useMutation({
    mutationFn: async (materialId: string) => {
      return apiRequest("DELETE", `/api/room-materials/${materialId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms", roomId, "materials"] });
      toast({
        title: "Material removed",
        description: "The material has been removed from this room.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove material. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteRoomMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/rooms/${roomId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "rooms"] });
      setLocation(`/project/${projectId}`);
      toast({
        title: "Room deleted",
        description: "The room has been deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete room. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmitMaterial = (data: MaterialForm) => {
    createMaterialMutation.mutate(data);
  };

  const watchProductId = materialForm.watch("productId");
  const currentProduct = products?.find((p) => p.id === watchProductId);

  if (roomLoading) {
    return (
      <div className="min-h-full">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-5 w-64" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <MaterialCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-medium mb-2">Room not found</h2>
          <p className="text-muted-foreground mb-4">
            The room you're looking for doesn't exist.
          </p>
          <Link href={`/project/${projectId}`}>
            <Button variant="outline">
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back to Project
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
          <Link href={`/project/${projectId}`}>
            <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-to-project">
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back to Project
            </Button>
          </Link>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight mb-1" data-testid="text-room-title">
                {room.name}
              </h1>
              {room.description && (
                <p className="text-muted-foreground max-w-2xl">
                  {room.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid="button-delete-room">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Room</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this room? This will remove all
                      material selections for this room.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteRoomMutation.mutate()}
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
          <h2 className="text-lg font-medium">Materials</h2>
          <div className="flex items-center gap-2">
            <div className="flex items-center border rounded-md p-0.5">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2"
                onClick={() => setViewMode("grid")}
                data-testid="button-view-grid"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2"
                onClick={() => setViewMode("list")}
                data-testid="button-view-list"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            <Dialog open={materialDialogOpen} onOpenChange={setMaterialDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-add-material">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Material
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add Material</DialogTitle>
                </DialogHeader>
                <Form {...materialForm}>
                  <form
                    onSubmit={materialForm.handleSubmit(onSubmitMaterial)}
                    className="space-y-4 mt-4"
                  >
                    <FormField
                      control={materialForm.control}
                      name="productId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              field.onChange(value);
                              const product = products?.find((p) => p.id === value);
                              setSelectedProduct(product || null);
                              materialForm.setValue("finish", "");
                              materialForm.setValue("treatment", "");
                            }}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-product">
                                <SelectValue placeholder="Select a product" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {products?.map((product) => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.name}
                                  {product.collection && ` (${product.collection})`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {currentProduct && (
                      <>
                        {currentProduct.availableFinishes &&
                          currentProduct.availableFinishes.length > 0 && (
                            <FormField
                              control={materialForm.control}
                              name="finish"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Finish</FormLabel>
                                  <Select
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger data-testid="select-finish">
                                        <SelectValue placeholder="Select finish" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {currentProduct.availableFinishes?.map((finish) => (
                                        <SelectItem key={finish} value={finish}>
                                          {finishLabels[finish] || finish}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                        {currentProduct.availableTreatments &&
                          currentProduct.availableTreatments.length > 0 && (
                            <FormField
                              control={materialForm.control}
                              name="treatment"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Surface Treatment</FormLabel>
                                  <Select
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger data-testid="select-treatment">
                                        <SelectValue placeholder="Select treatment" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {currentProduct.availableTreatments?.map((treatment) => (
                                        <SelectItem key={treatment} value={treatment}>
                                          {treatmentLabels[treatment] || treatment}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                      </>
                    )}
                    <FormField
                      control={materialForm.control}
                      name="position"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Position</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Main door, Shower door"
                              {...field}
                              data-testid="input-position"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={materialForm.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              data-testid="input-quantity"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={materialForm.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Additional notes about this material selection"
                              className="resize-none"
                              {...field}
                              data-testid="textarea-material-notes"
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
                        onClick={() => {
                          setMaterialDialogOpen(false);
                          materialForm.reset();
                          setSelectedProduct(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createMaterialMutation.isPending}
                        data-testid="button-submit-material"
                      >
                        {createMaterialMutation.isPending ? "Adding..." : "Add Material"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {materialsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <MaterialCardSkeleton key={i} />
            ))}
          </div>
        ) : materials && materials.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {materials.map((material) => (
                <MaterialCard
                  key={material.id}
                  material={material}
                  onDelete={() => deleteMaterialMutation.mutate(material.id)}
                />
              ))}
            </div>
          ) : (
            <Card className="border border-card-border divide-y divide-border">
              {materials.map((material) => (
                <MaterialListItem
                  key={material.id}
                  material={material}
                  onDelete={() => deleteMaterialMutation.mutate(material.id)}
                />
              ))}
            </Card>
          )
        ) : (
          <EmptyMaterialsState onAddClick={() => setMaterialDialogOpen(true)} />
        )}
      </div>
    </div>
  );
}
